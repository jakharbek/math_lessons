/* =====================================================================================
 * Тренажёр «Предел»: встроенный набор задач. Каждую задачу проверяет limittrainer.test.js: она проходит validate на трёх
 * языках, решается эталоном, типичные ошибки действительно неверны, предел совпадает с независимым численным расчётом.
 * В названиях — без формул: они стоят и на кнопках.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });

  MC.limitBank = [
    /* ---------------- приблизиться числами ---------------- */
    {
      key: 'lm-look-hole', kind: 'look', level: 1, look: { f: '(x^2-1)/(x-1)', a: '1' },
      title: t3('Дырка в графике', 'A hole in the graph', 'Grafikdagi teshik'),
      story: t3('В точке $x = 1$ функция не определена: деление на ноль. Но рядом с ней — всё в порядке.', 'At $x = 1$ the function is undefined: division by zero. But next to it everything is fine.', '$x = 1$ nuqtada funksiya aniqlanmagan: nolga bo‘lish. Lekin uning yonida hammasi joyida.'),
      idea: t3('Предел — это про соседей точки. Самой точки в области определения может и не быть.', 'A limit is about the neighbours of a point. The point itself may be outside the domain.', 'Limit — nuqtaning qo‘shnilari haqida. Nuqtaning o‘zi aniqlanish sohasida bo‘lmasligi ham mumkin.'),
    },
    {
      key: 'lm-look-sin', kind: 'look', level: 1, look: { f: 'sin(x)/x', a: '0' },
      title: t3('Первый замечательный предел в числах', 'The first remarkable limit in numbers', 'Birinchi ajoyib limit sonlarda'),
      story: t3('Возьмите калькулятор в режиме радиан и посмотрите, что происходит с отношением синуса к углу.', 'Take a calculator in the radian mode and see what happens to the ratio of the sine to the angle.', 'Kalkulyatorni radian rejimiga o‘tkazib, sinusning burchakka nisbati bilan nima bo‘lishini ko‘ring.'),
      idea: t3('Маленький угол и его синус почти равны. На этом держатся производные синуса и косинуса.', 'A small angle and its sine are almost equal. The derivatives of the sine and the cosine rest on this.', 'Kichik burchak va uning sinusi deyarli teng. Sinus va kosinus hosilalari shunga tayanadi.'),
    },
    {
      key: 'lm-look-sign', kind: 'look', level: 2, look: { f: 'x/abs(x)+x', a: '0' },
      title: t3('Две стороны не договорились', 'The two sides disagree', 'Ikki tomon kelisha olmadi'),
      story: t3('Модуль меняет поведение функции в нуле. Сравните таблицы слева и справа.', 'The absolute value changes the behaviour of the function at zero. Compare the left and the right tables.', 'Modul nolda funksiya xulqini o‘zgartiradi. Chap va o‘ng jadvallarni solishtiring.'),
      idea: t3('Общий предел есть, только если стороны дают одно число. Среднее двух чисел — не предел.', 'The two-sided limit exists only if the sides give one number. The average of two numbers is not a limit.', 'Umumiy limit faqat tomonlar bitta son bersa bor. Ikki son o‘rtachasi limit emas.'),
    },
    {
      key: 'lm-look-inf', kind: 'look', level: 2, look: { f: '1/(x-2)^2', a: '2' },
      title: t3('Значения растут без границы', 'The values grow without a bound', 'Qiymatlar chegarasiz o‘sadi'),
      story: t3('Квадрат в знаменателе не даёт знаку измениться.', 'The square in the denominator does not let the sign change.', 'Maxrajdagi kvadrat ishoraning o‘zgarishiga yo‘l qo‘ymaydi.'),
      idea: t3('Запись «предел равен бесконечности» означает: функция превысит любое число, если подойти достаточно близко.', '“The limit is infinity” means: the function exceeds any number if we come close enough.', '«Limit cheksizlikka teng» yozuvi: yetarlicha yaqin borsak, funksiya istalgan sondan oshadi.'),
    },
    /* ---------------- 0/0 ---------------- */
    {
      key: 'lm-alg-square', kind: 'algebra', level: 1, algebra: { f: '(x^2-9)/(x-3)', a: '3' },
      title: t3('Сократите и подставьте', 'Cancel and substitute', 'Qisqartiring va qo‘ying'),
      story: t3('Разность квадратов — самый частый способ раскрыть неопределённость.', 'The difference of squares is the most common way to resolve the form.', 'Kvadratlar ayirmasi — aniqmaslikni ochishning eng ko‘p uchraydigan usuli.'),
      idea: t3('Нули сверху и снизу — знак общего множителя. Уберите его, и останется обычная подстановка.', 'Zeros on the top and on the bottom are the sign of a common factor. Remove it and a plain substitution remains.', 'Yuqori va pastdagi nollar — umumiy ko‘paytuvchi belgisi. Uni olib tashlang, oddiy qo‘yish qoladi.'),
    },
    {
      key: 'lm-alg-quad', kind: 'algebra', level: 1, algebra: { f: '(x^2-x-6)/(x^2-4x+3)', a: '3' },
      title: t3('Квадратный трёхчлен сверху и снизу', 'Quadratics on the top and on the bottom', 'Yuqorida ham, pastda ham kvadrat uchhad'),
      idea: t3('Корень известен заранее — это сама точка. Второй множитель находится делением.', 'One root is known in advance: it is the point itself. The other factor is found by division.', 'Bitta ildiz oldindan ma’lum — bu nuqtaning o‘zi. Ikkinchi ko‘paytuvchi bo‘lish bilan topiladi.'),
    },
    {
      key: 'lm-alg-root', kind: 'algebra', level: 2, algebra: { f: '(sqrt(x+4)-2)/x', a: '0' },
      title: t3('Корень мешает сократить', 'A root prevents cancelling', 'Ildiz qisqartirishga xalaqit beradi'),
      story: t3('Разложить верх на множители не выйдет, пока в нём стоит корень.', 'The top cannot be factored while it contains a root.', 'Suratda ildiz turganda uni ko‘paytuvchilarga ajratib bo‘lmaydi.'),
      idea: t3('Сопряжённое выражение превращает разность корней в разность квадратов.', 'The conjugate turns a difference of roots into a difference of squares.', 'Qo‘shma ifoda ildizlar ayirmasini kvadratlar ayirmasiga aylantiradi.'),
    },
    {
      key: 'lm-alg-double', kind: 'algebra', level: 3, algebra: { f: '(x^3-3x-2)/(x^2+2x+1)', a: '-1' },
      title: t3('Одного сокращения мало', 'One cancellation is not enough', 'Bitta qisqartirish yetmaydi'),
      story: t3('После первого деления снова получится ноль на ноль.', 'After the first division you get zero over zero again.', 'Birinchi bo‘lishdan keyin yana nol bo‘lingan nol chiqadi.'),
      idea: t3('Множитель может стоять в квадрате: сокращайте, пока подстановка не даст ответ.', 'The factor may be squared: keep cancelling until the substitution gives an answer.', 'Ko‘paytuvchi kvadratda bo‘lishi mumkin: qo‘yish javob berguncha qisqartiring.'),
    },
    {
      key: 'lm-alg-roots', kind: 'algebra', level: 3, algebra: { f: '(x-3)/(sqrt(x+6)-sqrt(2x+3))', a: '3' },
      title: t3('Два корня в знаменателе', 'Two roots in the denominator', 'Maxrajda ikkita ildiz'),
      idea: t3('Корни могут стоять и снизу. Приём тот же, но следите за знаком разности квадратов.', 'The roots may be on the bottom too. The technique is the same, but watch the sign of the difference of squares.', 'Ildizlar pastda ham turishi mumkin. Usul o‘sha, lekin kvadratlar ayirmasi ishorasini kuzating.'),
    },
    /* ---------------- стороны ---------------- */
    {
      key: 'lm-side-jump', kind: 'sides', level: 1, sides: { l: 'x+1', r: '4-x', c: '2', a: '1' },
      title: t3('Скачок на стыке двух формул', 'A jump where two formulas meet', 'Ikki formula tutashgan joydagi sakrash'),
      story: t3('Слева от точки действует одна формула, справа — другая.', 'One formula works to the left of the point, another one to the right.', 'Nuqtadan chapda bitta formula, o‘ngda boshqasi ishlaydi.'),
      idea: t3('Две формулы дают два числа. Если они разные, график рвётся и одной точкой его не соединить.', 'Two formulas give two numbers. If they differ, the graph breaks and one point cannot join it.', 'Ikki formula ikki son beradi. Ular har xil bo‘lsa, grafik uziladi va uni bitta nuqta bilan ulab bo‘lmaydi.'),
    },
    {
      key: 'lm-side-hole', kind: 'sides', level: 2, sides: { l: '(x^2-4)/(x-2)', r: '3x-2', c: '1', a: '2' },
      title: t3('Точка стоит не на своём месте', 'The point is in the wrong place', 'Nuqta o‘z o‘rnida emas'),
      idea: t3('Предел и значение — разные вещи. Когда они не совпали, разрыв устраняется одной точкой.', 'The limit and the value are different things. When they do not coincide, one point removes the discontinuity.', 'Limit va qiymat — boshqa-boshqa narsa. Ular teng bo‘lmasa, uzilish bitta nuqta bilan yo‘qoladi.'),
    },
    {
      key: 'lm-side-second', kind: 'sides', level: 2, sides: { l: '1/x', r: 'x+2', c: '2', a: '0' },
      title: t3('С одной стороны — бесконечность', 'Infinity on one side', 'Bir tomonda — cheksizlik'),
      idea: t3('Хватает одной стороны без конечного предела, чтобы разрыв стал разрывом второго рода.', 'One side without a finite limit is enough for a discontinuity of the second kind.', 'Uzilish ikkinchi tur bo‘lishi uchun chekli limiti yo‘q bitta tomon yetarli.'),
    },
    {
      key: 'lm-side-k', kind: 'sides', level: 3, sides: { l: 'x^2+3', r: 'k*x-1', c: '', a: '2' },
      title: t3('Подберите k, чтобы не было разрыва', 'Choose k so that there is no break', 'Uzilish bo‘lmasligi uchun k ni tanlang'),
      story: t3('Наклон правой прямой можно менять. При каком $k$ она придёт в ту же точку, что и парабола?', 'The slope of the right line may be changed. For which $k$ does it come to the same point as the parabola?', 'O‘ng to‘g‘ri chiziq qiyaligini o‘zgartirish mumkin. Qaysi $k$ da u parabola bilan bir nuqtaga keladi?'),
      idea: t3('Непрерывность — это уравнение: предел слева равен пределу справа.', 'Continuity is an equation: the left limit equals the right one.', 'Uzluksizlik — bu tenglama: chap limit o‘ng limitga teng.'),
    },
    /* ---------------- бесконечность ---------------- */
    {
      key: 'lm-inf-equal', kind: 'infty', level: 1, infty: { f: '(3x^2-5x+1)/(x^2+4)', a: 'inf' },
      title: t3('Степени равны', 'Equal powers', 'Darajalar teng'),
      idea: t3('Вдали от нуля младшие слагаемые незаметны: остаётся отношение старших коэффициентов.', 'Far from zero the lower terms are negligible: the ratio of the leading coefficients remains.', 'Noldan uzoqda kichik hadlar sezilmaydi: bosh koeffitsiyentlar nisbati qoladi.'),
    },
    {
      key: 'lm-inf-zero', kind: 'infty', level: 1, infty: { f: '(5x+7)/(2x^2-x+1)', a: 'inf' },
      title: t3('Знаменатель растёт быстрее', 'The denominator grows faster', 'Maxraj tezroq o‘sadi'),
      idea: t3('Обе части бесконечно велики, но побеждает та, у которой степень выше.', 'Both parts are infinitely large, but the one with the higher power wins.', 'Ikkala qism ham cheksiz katta, lekin darajasi yuqorisi yutadi.'),
    },
    {
      key: 'lm-inf-root', kind: 'infty', level: 2, infty: { f: 'sqrt(9x^2+x)/(2x-1)', a: 'inf' },
      title: t3('Корень делит степень пополам', 'A root halves the power', 'Ildiz darajani ikkiga bo‘ladi'),
      idea: t3('Корень из многочлена второй степени растёт как первая степень.', 'The square root of a second-degree polynomial grows like the first power.', 'Ikkinchi darajali ko‘phad ildizi birinchi daraja kabi o‘sadi.'),
    },
    {
      key: 'lm-inf-minus', kind: 'infty', level: 3, infty: { f: 'sqrt(4x^2+3)/(x+5)', a: '-inf' },
      title: t3('Минус бесконечность и корень', 'Minus infinity and a root', 'Minus cheksizlik va ildiz'),
      story: t3('Корень всегда неотрицателен, а знаменатель при больших отрицательных $x$ — отрицателен.', 'A root is never negative, while the denominator is negative for large negative $x$.', 'Ildiz hech qachon manfiy emas, maxraj esa katta manfiy $x$ larda manfiy.'),
      idea: t3('$\\sqrt{x^2} = |x|$, а не $x$. Слева от нуля это меняет знак ответа.', '$\\sqrt{x^2} = |x|$, not $x$. To the left of zero this changes the sign of the answer.', '$\\sqrt{x^2} = |x|$, $x$ emas. Noldan chapda bu javob ishorasini o‘zgartiradi.'),
    },
    {
      key: 'lm-inf-diff', kind: 'infty', level: 3, infty: { f: 'sqrt(x^2+6x)-x', a: 'inf' },
      title: t3('Бесконечность минус бесконечность', 'Infinity minus infinity', 'Cheksizlik minus cheksizlik'),
      story: t3('Два огромных числа почти равны. Чему равна их разность?', 'Two huge numbers are almost equal. What is their difference?', 'Ikki ulkan son deyarli teng. Ularning ayirmasi nechaga teng?'),
      idea: t3('Разность двух бесконечностей может быть любой. Сопряжённое превращает её в дробь.', 'The difference of two infinities may be anything. The conjugate turns it into a fraction.', 'Ikki cheksizlik ayirmasi har qanday bo‘lishi mumkin. Qo‘shma ifoda uni kasrga aylantiradi.'),
    },
    /* ---------------- замечательные пределы ---------------- */
    {
      key: 'lm-trig-ratio', kind: 'trig', level: 1, trig: { f: 'sin(5x)/sin(2x)' },
      title: t3('Отношение двух синусов', 'The ratio of two sines', 'Ikki sinus nisbati'),
      idea: t3('Синус маленького угла заменяется самим углом — вместе с множителем внутри.', 'The sine of a small angle is replaced with the angle itself, together with the factor inside.', 'Kichik burchak sinusi burchakning o‘ziga almashtiriladi — ichidagi ko‘paytuvchi bilan birga.'),
    },
    {
      key: 'lm-trig-cos', kind: 'trig', level: 2, trig: { f: '(1-cos(3x))/x^2' },
      title: t3('Косинус и половина квадрата', 'The cosine and half of a square', 'Kosinus va kvadratning yarmi'),
      idea: t3('Единица минус косинус — величина второго порядка: она мала как квадрат угла.', 'One minus the cosine is a quantity of the second order: it is as small as the square of the angle.', 'Bir minus kosinus — ikkinchi tartibli kattalik: u burchak kvadrati kabi kichik.'),
    },
    {
      key: 'lm-trig-mix', kind: 'trig', level: 2, trig: { f: 'ln(1+4x)/(exp(2x)-1)' },
      title: t3('Логарифм и экспонента', 'A logarithm and an exponential', 'Logarifm va eksponenta'),
      idea: t3('Логарифм от числа рядом с единицей и экспонента рядом с нулём в главном — просто множитель при $x$.', 'The logarithm of a number near one and the exponential near zero are, in the main, just a factor times $x$.', 'Birga yaqin son logarifmi va nol yaqinidagi eksponenta asosan shunchaki $x$ oldidagi ko‘paytuvchi.'),
    },
    {
      key: 'lm-trig-tansin', kind: 'trig', level: 3, trig: { f: '(tan(x)-sin(x))/(x*(1-cos(2x)))' },
      title: t3('Разность, в которой главные члены исчезают', 'A difference whose leading terms vanish', 'Bosh hadlari yo‘qoladigan ayirma'),
      story: t3('Замените тангенс и синус по отдельности — и получите ноль. Вынесите $\\operatorname{tg} x$ за скобку.', 'Replace the tangent and the sine separately — and you get zero. Take $\\tan x$ out of the parentheses instead.', 'Tangens va sinusni alohida almashtirsangiz — nol chiqadi. $\\operatorname{tg} x$ ni qavsdan chiqaring.'),
      idea: t3('Слагаемые нельзя заменять по одному: $\\operatorname{tg} x - \\sin x$ — малая третьего порядка.', 'Terms may not be replaced one by one: $\\tan x - \\sin x$ is small of the third order.', 'Hadlarni birma-bir almashtirib bo‘lmaydi: $\\operatorname{tg} x - \\sin x$ — uchinchi tartibli kichik miqdor.'),
    },
    /* ---------------- число e ---------------- */
    {
      key: 'lm-exp-bank', kind: 'expo', level: 1, expo: { base: '1+2/x', pow: 'x', a: 'inf' },
      title: t3('Проценты, которые начисляют всё чаще', 'Interest added more and more often', 'Tobora tez-tez qo‘shiladigan foizlar'),
      story: t3('Двести процентов годовых делят на $x$ начислений в год. Во сколько раз вырастет вклад, если начислять непрерывно?', 'Two hundred per cent a year is split into $x$ payments. How many times does the deposit grow if interest is added continuously?', 'Yiliga ikki yuz foiz $x$ ta qo‘shishga bo‘linadi. Foiz uzluksiz qo‘shilsa, omonat necha marta o‘sadi?'),
      idea: t3('Чем чаще начисление, тем больше итог, но он упирается в число $e^{c}$.', 'The more often interest is added, the larger the result, but it is limited by the number $e^{c}$.', 'Foiz qancha tez-tez qo‘shilsa, natija shuncha katta, lekin u $e^{c}$ soniga tiraladi.'),
    },
    {
      key: 'lm-exp-frac', kind: 'expo', level: 2, expo: { base: '(x+2)/(x-1)', pow: 'x', a: 'inf' },
      title: t3('Дробь в большой степени', 'A fraction to a large power', 'Katta darajadagi kasr'),
      idea: t3('Сначала выделите единицу: дробь — это один плюс маленькая добавка.', 'Split off the one first: the fraction is one plus a small addition.', 'Avval birni ajrating: kasr — bir plyus kichik qo‘shimcha.'),
    },
    {
      key: 'lm-exp-zero', kind: 'expo', level: 2, expo: { base: '1-3x', pow: '1/x', a: '0' },
      title: t3('Тот же вид, но около нуля', 'The same form but near zero', 'O‘sha ko‘rinish, faqat nol yaqinida'),
      idea: t3('Бесконечный показатель бывает и при $x \\to 0$. Отрицательная добавка даёт отрицательную степень $e$.', 'An infinite exponent also happens for $x \\to 0$. A negative addition gives a negative power of $e$.', 'Cheksiz daraja $x \\to 0$ da ham bo‘ladi. Manfiy qo‘shimcha $e$ ning manfiy darajasini beradi.'),
    },
    /* ---------------- Лопиталь ---------------- */
    {
      key: 'lm-lh-exp', kind: 'lhop', level: 1, lhop: { f: '(exp(x)-1)/sin(2x)', a: '0' },
      title: t3('Один шаг правила Лопиталя', 'One round of L’Hôpital’s rule', 'Lopital qoidasining bitta qadami'),
      idea: t3('Правило сравнивает скорости: отношение малых величин заменяется отношением их производных.', 'The rule compares rates: the ratio of small quantities is replaced with the ratio of their derivatives.', 'Qoida tezliklarni solishtiradi: kichik miqdorlar nisbati hosilalari nisbatiga almashtiriladi.'),
    },
    {
      key: 'lm-lh-twice', kind: 'lhop', level: 2, lhop: { f: '(exp(x)-1-x)/x^2', a: '0' },
      title: t3('Придётся применить дважды', 'It must be applied twice', 'Ikki marta qo‘llashga to‘g‘ri keladi'),
      idea: t3('После первого шага неопределённость может остаться. Проверяйте вид каждый раз.', 'The indeterminate form may remain after the first round. Check the form every time.', 'Birinchi qadamdan keyin aniqmaslik qolishi mumkin. Ko‘rinishni har safar tekshiring.'),
    },
    {
      key: 'lm-lh-log', kind: 'lhop', level: 2, lhop: { f: 'ln(x)/sqrt(x)', a: 'inf' },
      title: t3('Кто растёт быстрее: логарифм или корень', 'Which grows faster: a logarithm or a root', 'Qaysi biri tezroq o‘sadi: logarifm yoki ildiz'),
      idea: t3('Любая положительная степень $x$ в конце концов обгоняет логарифм.', 'Any positive power of $x$ eventually overtakes the logarithm.', '$x$ ning har qanday musbat darajasi oxir-oqibat logarifmdan o‘zib ketadi.'),
    },
    {
      key: 'lm-lh-trap', kind: 'lhop', level: 3, lhop: { f: '(x^2+3x-1)/(2x+1)', a: '1' },
      title: t3('Ловушка: можно ли применять правило', 'A trap: may the rule be applied', 'Tuzoq: qoidani qo‘llash mumkinmi'),
      story: t3('Производные сверху и снизу взять легко. Но сначала проверьте условие.', 'The derivatives of the top and the bottom are easy. But check the condition first.', 'Surat va maxraj hosilalarini olish oson. Lekin avval shartni tekshiring.'),
      idea: t3('Без неопределённости правило Лопиталя даёт неверный ответ. Проверка вида — не формальность.', 'Without an indeterminate form L’Hôpital’s rule gives a wrong answer. Checking the form is not a formality.', 'Aniqmasliksiz Lopital qoidasi noto‘g‘ri javob beradi. Ko‘rinishni tekshirish — rasmiyatchilik emas.'),
    },
    /* ---------------- ε–δ ---------------- */
    {
      key: 'lm-eps-line', kind: 'eps', level: 1, eps: { f: '3x-1', a: '2', eps: 0.3 },
      title: t3('Первая дельта: прямая', 'The first delta: a line', 'Birinchi delta: to‘g‘ri chiziq'),
      story: t3('Соперник требует: значение функции должно отличаться от предела меньше чем на $\\varepsilon$. Насколько близко к точке нужно держаться?', 'The opponent demands: the value must differ from the limit by less than $\\varepsilon$. How close to the point must you stay?', 'Raqib talabi: funksiya qiymati limitdan $\\varepsilon$ dan kam farq qilsin. Nuqtaga qancha yaqin turish kerak?'),
      idea: t3('Прямая растягивает расстояния в одно и то же число раз, поэтому дельта — это эпсилон, делённое на наклон.', 'A line stretches distances by the same factor, so delta is epsilon divided by the slope.', 'To‘g‘ri chiziq masofalarni bir xil marta cho‘zadi, shuning uchun delta — epsilonning qiyalikka nisbati.'),
    },
    {
      key: 'lm-eps-down', kind: 'eps', level: 2, eps: { f: '5-2x', a: '1', eps: 0.05 },
      title: t3('Убывающая прямая и маленькая ε', 'A decreasing line and a small ε', 'Kamayuvchi to‘g‘ri chiziq va kichik ε'),
      idea: t3('Знак наклона не важен: в расстоянии участвует его модуль.', 'The sign of the slope does not matter: the distance uses its absolute value.', 'Qiyalik ishorasi muhim emas: masofada uning moduli qatnashadi.'),
    },
    {
      key: 'lm-eps-parabola', kind: 'eps', level: 3, eps: { f: 'x^2', a: '2', eps: 0.5 },
      title: t3('Парабола: окно зависит от стороны', 'A parabola: the window depends on the side', 'Parabola: oyna tomonga bog‘liq'),
      story: t3('Справа парабола круче, чем слева, поэтому из полосы она выходит раньше.', 'The parabola is steeper on the right than on the left, so it leaves the band sooner there.', 'Parabola o‘ngda chapdagidan tikroq, shuning uchun yo‘lakdan ertaroq chiqadi.'),
      idea: t3('Множитель $x + 2$ меняется, поэтому его сначала ограничивают, а уже потом выбирают дельту.', 'The factor $x + 2$ changes, so it is bounded first and only then delta is chosen.', '$x + 2$ ko‘paytuvchi o‘zgaradi, shuning uchun avval u chegaralanadi, keyin delta tanlanadi.'),
    },
    /* ---------------- последовательности ---------------- */
    {
      key: 'lm-seq-frac', kind: 'seq', level: 1, seq: { f: '(2n+1)/n', eps: 0.02 },
      title: t3('С какого номера всё близко', 'From which number on everything is close', 'Qaysi raqamdan boshlab hammasi yaqin'),
      idea: t3('Предел последовательности — это игра: на любую точность найдётся номер, после которого она соблюдается.', 'The limit of a sequence is a game: for any accuracy there is a number after which it holds.', 'Ketma-ketlik limiti — o‘yin: har qanday aniqlikka undan keyin u saqlanadigan raqam topiladi.'),
    },
    {
      key: 'lm-seq-gd', kind: 'seq', level: 2, seq: { f: '3+4*0.8^n', eps: 0.01 },
      title: t3('Градиентный спуск как последовательность', 'Gradient descent as a sequence', 'Gradiyent tushish ketma-ketlik sifatida'),
      story: t3('Вес после $n$-го шага спуска на параболе с минимумом в точке 3. На каждом шаге расстояние до минимума умножается на 0,8.', 'The weight after step $n$ of descent on a parabola with its minimum at 3. Every step multiplies the distance to the minimum by 0.8.', 'Minimumi 3 nuqtada bo‘lgan parabolada tushishning $n$-qadamidan keyingi vazn. Har qadamda minimumgacha masofa 0,8 ga ko‘paytiriladi.'),
      idea: t3('Обучение сходится, когда веса образуют последовательность с пределом. Номер $N$ — это число шагов до нужной точности.', 'Training converges when the weights form a sequence with a limit. The number $N$ is the number of steps to the accuracy we need.', 'Vaznlar limitli ketma-ketlik hosil qilsa, o‘qitish yaqinlashadi. $N$ — kerakli aniqlikkacha qadamlar soni.'),
    },
    {
      key: 'lm-seq-alt', kind: 'seq', level: 2, seq: { f: '(-1)^n*n/(n+1)', eps: 0.01 },
      title: t3('Последовательность, которая прыгает', 'A sequence that jumps', 'Sakraydigan ketma-ketlik'),
      idea: t3('Две подпоследовательности с разными пределами — доказательство, что общего предела нет.', 'Two subsequences with different limits prove that there is no common limit.', 'Limiti har xil ikki qism ketma-ketlik — umumiy limit yo‘qligining isboti.'),
    },
    {
      key: 'lm-seq-damp', kind: 'seq', level: 3, seq: { f: '1+(-1)^n/(2n)', eps: 0.05 },
      title: t3('Прыгает, но успокаивается', 'It jumps but settles down', 'Sakraydi, lekin tinchlanadi'),
      idea: t3('Смена знака не мешает пределу, если размах прыжков стремится к нулю.', 'Changing signs do not spoil the limit if the size of the jumps tends to zero.', 'Sakrashlar kengligi nolga intilsa, ishora almashishi limitga xalaqit bermaydi.'),
    },
    /* ---------------- производная по определению ---------------- */
    {
      key: 'lm-dq-square', kind: 'dq', level: 1, dq: { f: 'x^2', a: '3' },
      title: t3('Секущая становится касательной', 'A secant becomes a tangent', 'Kesuvchi urinmaga aylanadi'),
      idea: t3('Производная — это предел. Все правила дифференцирования получены из этого вычисления.', 'The derivative is a limit. All differentiation rules come from this computation.', 'Hosila — bu limit. Barcha differensiallash qoidalari shu hisobdan olingan.'),
    },
    {
      key: 'lm-dq-frac', kind: 'dq', level: 2, dq: { f: '1/x', a: '2' },
      title: t3('Производная дроби без формул', 'The derivative of a fraction without formulas', 'Kasr hosilasi formulasiz'),
      idea: t3('Приведите к общему знаменателю — и множитель $h$ появится сам.', 'Bring to a common denominator — and the factor $h$ appears by itself.', 'Umumiy maxrajga keltiring — $h$ ko‘paytuvchi o‘zi paydo bo‘ladi.'),
    },
    {
      key: 'lm-dq-root', kind: 'dq', level: 3, dq: { f: 'sqrt(x)', a: '4' },
      title: t3('Производная корня по определению', 'The derivative of a root from the definition', 'Ildiz hosilasi ta’rif bo‘yicha'),
      idea: t3('Здесь встречаются два приёма сразу: разностное отношение и сопряжённое выражение.', 'Two techniques meet here: the difference quotient and the conjugate.', 'Bu yerda ikki usul uchrashadi: ayirmali nisbat va qo‘shma ifoda.'),
    },
    /* ---------------- пути ---------------- */
    {
      key: 'lm-path-xy', kind: 'path', level: 2, path: { f: 'x*y/(x^2+y^2)', paths: ['t; 0', 't; t'] },
      title: t3('Две дороги к одной точке', 'Two roads to one point', 'Bitta nuqtaga ikki yo‘l'),
      story: t3('К началу координат можно идти по оси $x$, а можно — по диагонали.', 'You can go to the origin along the $x$ axis or along the diagonal.', 'Koordinatalar boshiga $x$ o‘qi bo‘ylab ham, diagonal bo‘ylab ham borish mumkin.'),
      idea: t3('На плоскости сторон не две, а бесконечно много. Двух разных ответов достаточно, чтобы предела не было.', 'In the plane there are not two sides but infinitely many. Two different answers are enough for the limit not to exist.', 'Tekislikda tomonlar ikkita emas, cheksiz ko‘p. Limit yo‘qligi uchun ikki xil javob yetarli.'),
    },
    {
      key: 'lm-path-parabola', kind: 'path', level: 3, path: { f: 'x^2*y/(x^4+y^2)', paths: ['t; t', 't; 2t', 't; t^2'] },
      title: t3('Все прямые согласны, а парабола — нет', 'All lines agree but the parabola does not', 'Barcha to‘g‘ri chiziqlar rozi, parabola esa yo‘q'),
      idea: t3('Проверить все прямые недостаточно: функция может обмануть их все и выдать себя на кривой.', 'Checking all lines is not enough: the function may deceive them all and give itself away on a curve.', 'Barcha to‘g‘ri chiziqlarni tekshirish yetarli emas: funksiya ularning hammasini aldab, egri chiziqda o‘zini fosh qilishi mumkin.'),
    },
    {
      key: 'lm-path-exists', kind: 'path', level: 3, path: { f: 'x^2*y/(x^2+y^2)', paths: ['t; 0', 't; t', 't^2; t'] },
      title: t3('Когда предел всё-таки есть', 'When the limit does exist', 'Limit baribir bor bo‘lganda'),
      idea: t3('Верх мал как третья степень расстояния, низ — как вторая. Поэтому дробь мала во всех направлениях.', 'The top is as small as the cube of the distance, the bottom as its square. So the fraction is small in all directions.', 'Surat masofa kubi kabi, maxraj kvadrati kabi kichik. Shuning uchun kasr barcha yo‘nalishlarda kichik.'),
    },
    /* ---------------- зажатая функция ---------------- */
    {
      key: 'lm-sq-sin', kind: 'squeeze', level: 2, squeeze: { m: 'x^2', g: 'sin(1/x)', lo: -1, hi: 1, a: '0' },
      title: t3('Бешеные колебания в узком коридоре', 'Wild oscillations in a narrow corridor', 'Tor yo‘lakdagi shiddatli tebranish'),
      story: t3('Около нуля синус успевает сделать бесконечно много колебаний.', 'Near zero the sine makes infinitely many oscillations.', 'Nol yaqinida sinus cheksiz ko‘p marta tebranib ulguradi.'),
      idea: t3('Не нужно знать, где именно функция: достаточно знать, между чем она зажата.', 'You need not know where exactly the function is: it is enough to know what it is squeezed between.', 'Funksiya aynan qayerda ekanini bilish shart emas: u nimalar orasida siqilganini bilish yetarli.'),
    },
    {
      key: 'lm-sq-inf', kind: 'squeeze', level: 1, squeeze: { m: '1/x', g: 'cos(x)', lo: -1, hi: 1, a: 'inf' },
      title: t3('Затухающая волна', 'A fading wave', 'So‘nuvchi to‘lqin'),
      idea: t3('Косинус не успокаивается никогда, но деление на растущее число гасит его.', 'The cosine never settles, but division by a growing number damps it.', 'Kosinus hech qachon tinchlanmaydi, lekin o‘suvchi songa bo‘lish uni so‘ndiradi.'),
    },
    {
      key: 'lm-sq-abs', kind: 'squeeze', level: 3, squeeze: { m: '3x', g: 'cos(2/x)', lo: -1, hi: 1, a: '0' },
      title: t3('Множитель меняет знак', 'The factor changes its sign', 'Ko‘paytuvchi ishorasini o‘zgartiradi'),
      idea: t3('Слева от нуля множитель отрицателен, поэтому границы записывают через модуль.', 'To the left of zero the factor is negative, so the bounds are written with the absolute value.', 'Noldan chapda ko‘paytuvchi manfiy, shuning uchun chegaralar modul orqali yoziladi.'),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
