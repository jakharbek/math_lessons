/* =====================================================================================
 * Тренажёр «Экстремумы»: справка каждого поля ответа и «что проверить» при неузнанной ошибке — на трёх языках.
 * Запись: rule — формула (или [ru, en, uz]), exIn и ex — пример на своих числах, ru | en | uz — [название, что это,
 * [как считать], частая ошибка, что проверить]. Подключается после steptext.js, до texts.js. TeX — в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const PTS = [R`высоты $1;\ 4;\ 2$`, R`heights $1,\ 4,\ 2$`, R`balandliklar $1;\ 4;\ 2$`];
  const GR = [R`точки $(0; 5),\ (1; 1),\ (3; 4),\ (4; 2)$`, R`points $(0, 5),\ (1, 1),\ (3, 4),\ (4, 2)$`, R`nuqtalar $(0; 5),\ (1; 1),\ (3; 4),\ (4; 2)$`];
  const F = {
    nodeType: {
      rule: R`y_{i-1} < y_i > y_{i+1} \;\Rightarrow\; \max`, exIn: PTS, ex: [R`1 < 4 > 2 \;\Rightarrow\; \max`],
      ru: ['Вершина графика', 'Чем вершина является для своих ближайших соседей.', ['Сравните высоту с соседом слева.', 'Сравните с соседом справа.', 'Выше обоих — максимум, ниже обоих — минимум, между ними — не экстремум.'], 'Вершина может быть локальным максимумом и при этом лежать ниже другой далёкой вершины.', 'Сравните высоту вершины только с двумя соседними.'],
      en: ['A vertex of the graph', 'What the vertex is for its nearest neighbours.', ['Compare the height with the left neighbour.', 'Compare it with the right one.', 'Above both is a maximum, below both is a minimum, between them is not an extremum.'], 'A vertex may be a local maximum and still lie below another distant vertex.', 'Compare the height of the vertex only with the two neighbours.'],
      uz: ['Grafik uchi', 'Uch eng yaqin qo‘shnilariga nisbatan nima ekani.', ['Balandlikni chap qo‘shni bilan solishtiring.', 'O‘ng qo‘shni bilan solishtiring.', 'Ikkalasidan baland — maksimum, ikkalasidan past — minimum, ular orasida — ekstremum emas.'], 'Uch lokal maksimum bo‘lib, boshqa uzoq uchdan past bo‘lishi mumkin.', 'Uch balandligini faqat ikki qo‘shnisi bilan solishtiring.'],
    },
    locMax: {
      rule: R`f(x) \le f(x_0),\quad  x \approx x_0`, exIn: GR, ex: [R`x_0 = 3`],
      ru: ['Точки локального максимума', 'Все внутренние точки, рядом с которыми график не поднимается выше.', ['Просмотрите внутренние вершины.', 'Выпишите x каждой вершины, которая выше обоих соседей.'], 'Концы отрезка сюда не входят, даже если они самые высокие.', 'Посмотрите ещё раз на ответы прошлого шага: нужны все точки с типом «максимум».'],
      en: ['Points of local maxima', 'All inner points near which the graph does not go higher.', ['Look through the inner vertices.', 'Write x for every vertex that is above both neighbours.'], 'The ends of the segment are not included even if they are the highest.', 'Look at the answers of the previous step again: all points of the type “maximum” are needed.'],
      uz: ['Lokal maksimum nuqtalari', 'Yaqinida grafik balandroqqa chiqmaydigan barcha ichki nuqtalar.', ['Ichki uchlarni ko‘rib chiqing.', 'Ikkala qo‘shnisidan baland har bir uchning x ini yozing.'], 'Kesma uchlari eng baland bo‘lsa ham bu yerga kirmaydi.', 'Oldingi qadam javoblariga yana qarang: «maksimum» turidagi barcha nuqtalar kerak.'],
    },
    locMin: {
      rule: R`f(x) \ge f(x_0),\quad  x \approx x_0`, exIn: GR, ex: [R`x_0 = 1`],
      ru: ['Точки локального минимума', 'Все внутренние точки, рядом с которыми график не опускается ниже.', ['Просмотрите внутренние вершины.', 'Выпишите x каждой вершины, которая ниже обоих соседей.'], 'Локальный минимум может оказаться выше локального максимума в другом месте графика.', 'Нужны все точки с типом «минимум» из прошлого шага.'],
      en: ['Points of local minima', 'All inner points near which the graph does not go lower.', ['Look through the inner vertices.', 'Write x for every vertex that is below both neighbours.'], 'A local minimum may be higher than a local maximum in another place of the graph.', 'All points of the type “minimum” from the previous step are needed.'],
      uz: ['Lokal minimum nuqtalari', 'Yaqinida grafik pastroqqa tushmaydigan barcha ichki nuqtalar.', ['Ichki uchlarni ko‘rib chiqing.', 'Ikkala qo‘shnisidan past har bir uchning x ini yozing.'], 'Lokal minimum grafikning boshqa joyidagi lokal maksimumdan baland bo‘lishi mumkin.', 'Oldingi qadamdagi «minimum» turidagi barcha nuqtalar kerak.'],
    },
    gMax: {
      rule: R`M \ge f(x),\quad  x \in [a; b]`, exIn: GR, ex: [R`M = \max\{5;\ 1;\ 4;\ 2\} = 5`],
      ru: ['Глобальный максимум', 'Наибольшее значение функции на всём множестве.', ['Выпишите значения у всех кандидатов, включая концы.', 'Выберите самое большое.'], 'Самый заметный локальный максимум не всегда самый высокий: проверьте концы.', 'Сравните все значения, в том числе на концах.'],
      en: ['The global maximum', 'The greatest value of the function on the whole set.', ['Write the values at all candidates, the ends included.', 'Choose the largest.'], 'The most noticeable local maximum is not always the highest: check the ends.', 'Compare all values, those at the ends too.'],
      uz: ['Global maksimum', 'Funksiyaning butun to‘plamdagi eng katta qiymati.', ['Barcha nomzodlardagi, uchlardagi ham, qiymatlarni yozing.', 'Eng kattasini tanlang.'], 'Eng ko‘zga tashlanadigan lokal maksimum har doim ham eng baland emas: uchlarni tekshiring.', 'Barcha qiymatlarni, uchlardagini ham solishtiring.'],
    },
    gMin: {
      rule: R`m \le f(x),\quad  x \in [a; b]`, exIn: GR, ex: [R`m = \min\{5;\ 1;\ 4;\ 2\} = 1`],
      ru: ['Глобальный минимум', 'Наименьшее значение функции на всём множестве.', ['Выпишите значения у всех кандидатов, включая концы.', 'Выберите самое маленькое.'], 'Из отрицательных чисел меньше то, у которого модуль больше: −7 меньше, чем −2.', 'Сравните все значения, в том числе на концах.'],
      en: ['The global minimum', 'The smallest value of the function on the whole set.', ['Write the values at all candidates, the ends included.', 'Choose the smallest.'], 'Of two negative numbers the smaller one has the larger absolute value: −7 is less than −2.', 'Compare all values, those at the ends too.'],
      uz: ['Global minimum', 'Funksiyaning butun to‘plamdagi eng kichik qiymati.', ['Barcha nomzodlardagi, uchlardagi ham, qiymatlarni yozing.', 'Eng kichigini tanlang.'], 'Ikki manfiy sondan moduli katta bo‘lgani kichik: −7 soni −2 dan kichik.', 'Barcha qiymatlarni, uchlardagini ham solishtiring.'],
    },
    where: {
      rule: R`\{x:\ f(x) = M\}`, exIn: [R`$f(-1) = 2,\ f(1) = 2,\ M = 2$`, R`$f(-1) = 2,\ f(1) = 2,\ M = 2$`, R`$f(-1) = 2,\ f(1) = 2,\ M = 2$`], ex: [R`x = -1;\ 1`],
      ru: ['Где достигается', 'Точка или несколько точек, в которых функция равна найденному числу.', ['Найдите кандидата с этим значением.', 'Проверьте, нет ли второго такого же.'], 'Здесь нужен x, а не само значение.', 'Вернитесь к кандидату, который дал это значение.'],
      en: ['Where it is attained', 'The point or several points where the function equals the number found.', ['Find the candidate with this value.', 'Check whether there is another one with the same value.'], 'It is x that is needed here, not the value itself.', 'Return to the candidate that gave this value.'],
      uz: ['Qayerda erishiladi', 'Funksiya topilgan songa teng bo‘ladigan nuqta yoki nuqtalar.', ['Shu qiymatli nomzodni toping.', 'Xuddi shundayi yana bormi, tekshiring.'], 'Bu yerda qiymatning o‘zi emas, x kerak.', 'Shu qiymatni bergan nomzodga qayting.'],
    },
    inEnd: {
      rule: R`a < x_0 < b\ \ \text{|}\ \ x_0 \in \{a; b\}`, exIn: [R`отрезок $[0; 4]$, $x_0 = 0$`, R`segment $[0, 4]$, $x_0 = 0$`, R`kesma $[0; 4]$, $x_0 = 0$`], ex: [R`x_0 = a`],
      ru: ['Внутри или на конце', 'Место глобального экстремума: внутренняя точка или край отрезка.', ['Сравните точку с левым концом.', 'Сравните с правым концом.'], 'Если значение достигается и внутри, и на конце, верно «и там и там».', 'Сравните точку с концами отрезка.'],
      en: ['Inside or at an end', 'The place of the global extremum: an inner point or an edge of the segment.', ['Compare the point with the left end.', 'Compare it with the right end.'], 'If the value is attained both inside and at an end, “both” is right.', 'Compare the point with the ends of the segment.'],
      uz: ['Ichida yoki uchida', 'Global ekstremum joyi: ichki nuqta yoki kesma cheti.', ['Nuqtani chap uch bilan solishtiring.', 'O‘ng uch bilan solishtiring.'], 'Qiymatga ichida ham, uchida ham erishilsa, «ikkalasida ham» to‘g‘ri.', 'Nuqtani kesma uchlari bilan solishtiring.'],
    },
    df: {
      rule: R`(x^n)' = n x^{n-1},\quad (uv)' = u'v + uv'`, exIn: R`$f(x) = x^3 - 12x$`, ex: [R`f'(x) = 3x^2 - 12`],
      ru: ['Производная', 'Скорость роста функции: плюс — растёт, минус — убывает, ноль — на мгновение остановилась.', ['Продифференцируйте каждое слагаемое.', 'У сложной функции умножьте на производную внутренней.'], 'Производная числа — ноль, а множитель перед x остаётся.', 'Проверьте каждое слагаемое и внутренние производные.'],
      en: ['The derivative', 'The rate of growth: plus means increasing, minus means decreasing, zero means it has stopped for a moment.', ['Differentiate every term.', 'For a composite function multiply by the derivative of the inner one.'], 'The derivative of a number is zero, while a factor before x stays.', 'Check every term and the inner derivatives.'],
      uz: ['Hosila', 'O‘sish tezligi: plyus — o‘sadi, minus — kamayadi, nol — bir lahza to‘xtagan.', ['Har bir hadni differensiallang.', 'Murakkab funksiyada ichkisining hosilasiga ko‘paytiring.'], 'Sonning hosilasi — nol, x oldidagi ko‘paytuvchi esa qoladi.', 'Har bir hadni va ichki hosilalarni tekshiring.'],
    },
    zeros: {
      rule: R`f'(x) = 0`, exIn: R`$f'(x) = 3x^2 - 12$`, ex: [R`3(x - 2)(x + 2) = 0`, R`x = -2;\ 2`],
      ru: ['Нули производной', 'Точки, где касательная горизонтальна. Только среди них (и точек без производной) бывают локальные экстремумы.', ['Разложите производную на множители.', 'Приравняйте к нулю каждый множитель.', 'Проверьте, что сама функция в этих точках определена.'], 'Деление обеих частей на x теряет корень 0.', 'Подставьте свои точки в производную: должен получиться ноль.'],
      en: ['The zeros of the derivative', 'The points where the tangent is horizontal. Local extrema occur only among them (and the points without a derivative).', ['Factor the derivative.', 'Set every factor to zero.', 'Check that the function itself is defined there.'], 'Dividing both sides by x loses the root 0.', 'Substitute your points into the derivative: it must give zero.'],
      uz: ['Hosila nollari', 'Urinma gorizontal bo‘lgan nuqtalar. Lokal ekstremumlar faqat ular (va hosilasiz nuqtalar) orasida bo‘ladi.', ['Hosilani ko‘paytuvchilarga ajrating.', 'Har bir ko‘paytuvchini nolga tenglang.', 'Bu nuqtalarda funksiyaning o‘zi aniqlanganini tekshiring.'], 'Ikkala tomonni x ga bo‘lish 0 ildizni yo‘qotadi.', 'Nuqtalaringizni hosilaga qo‘ying: nol chiqishi kerak.'],
    },
    signs: {
      rule: R`f' > 0\ \nearrow\qquad f' < 0\ \searrow`, exIn: R`$f'(x) = 3x^2 - 12,\quad x > 2$`, ex: [R`f'(3) = 27 - 12 = 15 > 0`],
      ru: ['Знак на промежутке', 'Куда идёт функция между соседними критическими точками.', ['Возьмите удобное число внутри промежутка.', 'Подставьте его в производную.', 'Запишите только знак.'], 'Знаки не обязаны чередоваться: у корня чётной кратности знак не меняется.', 'Подставьте другое число из того же промежутка.'],
      en: ['The sign on an interval', 'Where the function goes between neighbouring critical points.', ['Take a convenient number inside the interval.', 'Substitute it into the derivative.', 'Write only the sign.'], 'The signs do not have to alternate: at a root of even multiplicity the sign does not change.', 'Substitute another number from the same interval.'],
      uz: ['Oraliqdagi ishora', 'Qo‘shni kritik nuqtalar orasida funksiya qayerga boradi.', ['Oraliq ichidan qulay son oling.', 'Uni hosilaga qo‘ying.', 'Faqat ishorani yozing.'], 'Ishoralar almashib turishi shart emas: juft karrali ildizda ishora o‘zgarmaydi.', 'Shu oraliqdan boshqa son qo‘yib ko‘ring.'],
    },
    type: {
      rule: R`{+}\to{-}:\ \max\qquad {-}\to{+}:\ \min`, exIn: [R`слева $f' > 0$, справа $f' < 0$`, R`$f' > 0$ on the left, $f' < 0$ on the right`, R`chapda $f' > 0$, o‘ngda $f' < 0$`], ex: [R`\nearrow\ \searrow\ \Rightarrow\ \max`],
      ru: ['Тип точки', 'Максимум, минимум или ни то ни другое.', ['Посмотрите на знак слева от точки.', 'Посмотрите на знак справа.', 'Знак один и тот же — экстремума нет.'], 'Производная равна нулю и у $x^3$ в нуле, но экстремума там нет.', 'Сравните знаки производной слева и справа от точки.'],
      en: ['The type of the point', 'A maximum, a minimum or neither.', ['Look at the sign on the left of the point.', 'Look at the sign on the right.', 'The same sign means no extremum.'], 'The derivative of $x^3$ is zero at zero too, but there is no extremum there.', 'Compare the signs of the derivative on the left and on the right of the point.'],
      uz: ['Nuqta turi', 'Maksimum, minimum yoki hech biri.', ['Nuqtadan chapdagi ishoraga qarang.', 'O‘ngdagi ishoraga qarang.', 'Ishora bir xil bo‘lsa — ekstremum yo‘q.'], '$x^3$ ning nolda hosilasi ham nol, lekin u yerda ekstremum yo‘q.', 'Nuqtadan chap va o‘ngdagi hosila ishoralarini solishtiring.'],
    },
    fval: {
      rule: R`f(x_0)`, exIn: R`$f(x) = x^3 - 12x,\ x_0 = 2$`, ex: [R`f(2) = 8 - 24 = -16`],
      ru: ['Значение функции', 'Высота графика в этой точке.', ['Подставьте число вместо каждого x в саму функцию.', 'Сначала степени, потом умножение, потом сложение.'], 'Подставлять нужно в $f$, а не в $f\'$.', 'Проверьте знаки при подстановке отрицательных чисел.'],
      en: ['The value of the function', 'The height of the graph at this point.', ['Put the number in place of every x in the function itself.', 'First powers, then multiplication, then addition.'], 'Substitute into $f$, not into $f\'$.', 'Check the signs when substituting negative numbers.'],
      uz: ['Funksiya qiymati', 'Grafikning shu nuqtadagi balandligi.', ['Funksiyaning o‘zidagi har bir x o‘rniga sonni qo‘ying.', 'Avval darajalar, keyin ko‘paytirish, keyin qo‘shish.'], '$f\'$ ga emas, $f$ ga qo‘yish kerak.', 'Manfiy sonlarni qo‘yishda ishoralarni tekshiring.'],
    },
    nod: {
      rule: R`f'_-(x_0) \ne f'_+(x_0)`, exIn: R`$f(x) = |x - 3|$`, ex: [R`f'_-(3) = -1,\quad f'_+(3) = 1`, R`x_0 = 3`],
      ru: ['Точки без производной', 'Острые места графика: изломы и острия. Функция там есть, а касательной нет.', ['Найдите, где под модулем или под корнем стоит ноль.', 'Проверьте, что функция в этой точке определена.'], 'Точка, где функция не определена (деление на ноль), сюда не относится.', 'Приравняйте к нулю выражение под модулем или под корнем.'],
      en: ['Points without a derivative', 'Sharp places of the graph: corners and cusps. The function is there but there is no tangent.', ['Find where the expression under the absolute value or the root is zero.', 'Check that the function is defined at this point.'], 'A point where the function is undefined (division by zero) does not count.', 'Set the expression under the absolute value or the root to zero.'],
      uz: ['Hosilasiz nuqtalar', 'Grafikning o‘tkir joylari: sinish va o‘tkir uchlar. Funksiya bor, urinma esa yo‘q.', ['Modul yoki ildiz ostidagi ifoda qayerda nol bo‘lishini toping.', 'Funksiya bu nuqtada aniqlanganini tekshiring.'], 'Funksiya aniqlanmagan nuqta (nolga bo‘lish) bunga kirmaydi.', 'Modul yoki ildiz ostidagi ifodani nolga tenglang.'],
    },
    slope: {
      rule: R`f'_{\pm}(x_0) = \lim_{h \to 0^{\pm}} \frac{f(x_0 + h) - f(x_0)}{h}`, exIn: R`$f(x) = |x|,\ x_0 = 0$`, ex: [R`x < 0:\ (-x)' = -1`, R`x > 0:\ (x)' = 1`],
      ru: ['Наклон с одной стороны', 'С какой крутизной график подходит к точке слева или выходит из неё вправо.', ['Раскройте модуль для нужной стороны.', 'Продифференцируйте получившуюся формулу и подставьте точку.', 'У корня наклон может быть бесконечным: запишите +∞ или −∞.'], 'Минус в индексе — это сторона, а не знак наклона.', 'Проверьте, с каким знаком раскрыт модуль на этой стороне.'],
      en: ['The slope on one side', 'How steeply the graph arrives at the point from the left or leaves it to the right.', ['Open the absolute value for this side.', 'Differentiate the formula and substitute the point.', 'For a root the slope may be infinite: write +∞ or −∞.'], 'The minus in the index is the side, not the sign of the slope.', 'Check with which sign the absolute value is opened on this side.'],
      uz: ['Bir tomondagi qiyalik', 'Grafik nuqtaga chapdan qanday tiklikda kelishi yoki undan o‘ngga qanday chiqishi.', ['Modulni kerakli tomon uchun oching.', 'Chiqqan formulani differensiallab, nuqtani qo‘ying.', 'Ildizda qiyalik cheksiz bo‘lishi mumkin: +∞ yoki −∞ yozing.'], 'Indeksdagi minus — tomon, qiyalik ishorasi emas.', 'Bu tomonda modul qaysi ishora bilan ochilganini tekshiring.'],
    },
    ddf: {
      rule: R`f''(x) = \left(f'(x)\right)'`, exIn: R`$f'(x) = 3x^2 - 12$`, ex: [R`f''(x) = 6x`],
      ru: ['Вторая производная', 'Как меняется наклон: плюс — график загибается вверх, минус — вниз.', ['Возьмите готовую первую производную.', 'Продифференцируйте её ещё раз.'], 'Дифференцируют $f\'$, а не саму $f$ второй раз с начала.', 'Продифференцируйте первую производную ещё раз по слагаемым.'],
      en: ['The second derivative', 'How the slope changes: plus means the graph bends up, minus means it bends down.', ['Take the first derivative.', 'Differentiate it once more.'], 'It is $f\'$ that is differentiated, not $f$ again from the start.', 'Differentiate the first derivative once more term by term.'],
      uz: ['Ikkinchi hosila', 'Qiyalik qanday o‘zgaradi: plyus — grafik yuqoriga egiladi, minus — pastga.', ['Tayyor birinchi hosilani oling.', 'Uni yana bir marta differensiallang.'], '$f$ ni boshidan emas, $f\'$ ni differensiallash kerak.', 'Birinchi hosilani hadma-had yana bir marta differensiallang.'],
    },
    curv: {
      rule: R`f''(x_0)`, exIn: R`$f''(x) = 6x,\ x_0 = -2$`, ex: [R`f''(-2) = -12`],
      ru: ['Изгиб в точке', 'Одно число, по знаку которого виден тип критической точки.', ['Подставьте критическую точку во вторую производную.'], 'Ноль здесь — не ошибка: значит, признак не даёт ответа.', 'Подставьте точку именно во вторую производную.'],
      en: ['The bend at the point', 'One number whose sign shows the type of the critical point.', ['Substitute the critical point into the second derivative.'], 'Zero here is not a mistake: it means the test gives no answer.', 'Substitute the point into the second derivative, not the first.'],
      uz: ['Nuqtadagi egilish', 'Ishorasi kritik nuqta turini ko‘rsatadigan bitta son.', ['Kritik nuqtani ikkinchi hosilaga qo‘ying.'], 'Bu yerdagi nol xato emas: alomat javob bermaydi degani.', 'Nuqtani aynan ikkinchi hosilaga qo‘ying.'],
    },
    verdict: {
      rule: R`f'' > 0:\ \min\quad f'' < 0:\ \max\quad f'' = 0:\ ?`, exIn: R`$f''(-2) = -12$`, ex: [R`-12 < 0 \Rightarrow \max`],
      ru: ['Что говорит признак', 'Вывод по знаку второй производной.', ['Плюс — чаша, на дне минимум.', 'Минус — горка, наверху максимум.', 'Ноль — признак молчит.'], 'Плюс — это минимум, а не максимум: легко перепутать.', 'Представьте чашу и горку.'],
      en: ['What the test says', 'The conclusion from the sign of the second derivative.', ['Plus is a cup with a minimum at the bottom.', 'Minus is a hill with a maximum on top.', 'Zero means the test is silent.'], 'Plus means a minimum, not a maximum: easy to confuse.', 'Imagine a cup and a hill.'],
      uz: ['Alomat nima deydi', 'Ikkinchi hosila ishorasidan xulosa.', ['Plyus — kosa, tubida minimum.', 'Minus — tepalik, cho‘qqida maksimum.', 'Nol — alomat jim.'], 'Plyus — maksimum emas, minimum: adashtirish oson.', 'Kosa va tepalikni tasavvur qiling.'],
    },
    order: {
      rule: R`f'(x_0) = \dots = f^{(n-1)}(x_0) = 0,\quad f^{(n)}(x_0) \ne 0`, exIn: R`$f(x) = x^4,\ x_0 = 0$`, ex: [R`f'' = 12x^2 \to 0,\quad f''' = 24x \to 0,\quad f^{(4)} = 24`, R`n = 4`],
      ru: ['Номер первой ненулевой производной', 'Сколько раз пришлось дифференцировать, пока в точке не получилось число, отличное от нуля.', ['Возьмите третью производную и подставьте точку.', 'Ноль — берите четвёртую, и так далее.'], 'Нужен номер производной, а не её значение.', 'Проверьте все производные меньшего порядка: они должны быть нулями.'],
      en: ['The number of the first non-zero derivative', 'How many times you had to differentiate until the number at the point was not zero.', ['Take the third derivative and substitute the point.', 'Zero — take the fourth one, and so on.'], 'The number of the derivative is needed, not its value.', 'Check all derivatives of lower orders: they must be zero.'],
      uz: ['Birinchi noldan farqli hosila raqami', 'Nuqtada noldan farqli son chiqquncha necha marta differensiallash kerak bo‘ldi.', ['Uchinchi hosilani olib, nuqtani qo‘ying.', 'Nol — to‘rtinchisini oling va hokazo.'], 'Hosilaning qiymati emas, raqami kerak.', 'Kichik tartibli barcha hosilalarni tekshiring: ular nol bo‘lishi kerak.'],
    },
    orderV: {
      rule: R`f^{(n)}(x_0)`, exIn: R`$f(x) = x^4,\ n = 4$`, ex: [R`f^{(4)}(0) = 24`],
      ru: ['Значение этой производной', 'Важен его знак: он решает, максимум это или минимум.', ['Подставьте точку в производную найденного порядка.'], 'При нечётном номере знак показывает, растёт функция или убывает, а экстремума нет.', 'Продифференцируйте нужное число раз и подставьте точку.'],
      en: ['The value of this derivative', 'Its sign matters: it decides between a maximum and a minimum.', ['Substitute the point into the derivative of the order found.'], 'For an odd number the sign shows whether the function increases or decreases, and there is no extremum.', 'Differentiate the required number of times and substitute the point.'],
      uz: ['Shu hosilaning qiymati', 'Uning ishorasi muhim: maksimum yoki minimumligini hal qiladi.', ['Nuqtani topilgan tartibli hosilaga qo‘ying.'], 'Toq raqamda ishora funksiya o‘sishi yoki kamayishini ko‘rsatadi, ekstremum esa yo‘q.', 'Kerakli marta differensiallab, nuqtani qo‘ying.'],
    },
    typeN: {
      rule: [R`n\ \text{чётное}:\ \text{экстремум};\quad n\ \text{нечётное}:\ \text{нет}`, R`n\ \text{even}:\ \text{an extremum};\quad n\ \text{odd}:\ \text{none}`, R`n\ \text{juft}:\ \text{ekstremum};\quad n\ \text{toq}:\ \text{yo‘q}`], exIn: R`$n = 4,\ f^{(4)}(0) = 24 > 0$`, ex: [R`\min`],
      ru: ['Тип по старшей производной', 'Рядом с точкой функция ведёт себя как степень $(x - x_0)^n$ с этим знаком.', ['Чётная степень похожа на параболу: экстремум есть.', 'Нечётная похожа на $x^3$: экстремума нет.', 'При чётной плюс — минимум, минус — максимум.'], 'Чётность важнее знака: сначала смотрите на номер.', 'Вспомните графики $x^3$ и $x^4$.'],
      en: ['The type by the higher derivative', 'Near the point the function behaves like the power $(x - x_0)^n$ with this sign.', ['An even power looks like a parabola: there is an extremum.', 'An odd one looks like $x^3$: there is none.', 'For an even one plus is a minimum, minus is a maximum.'], 'Parity comes before the sign: look at the number first.', 'Recall the graphs of $x^3$ and $x^4$.'],
      uz: ['Yuqori hosila bo‘yicha tur', 'Nuqta yaqinida funksiya shu ishorali $(x - x_0)^n$ daraja kabi.', ['Juft daraja parabolaga o‘xshaydi: ekstremum bor.', 'Toq daraja $x^3$ ga o‘xshaydi: ekstremum yo‘q.', 'Juftda plyus — minimum, minus — maksimum.'], 'Juftlik ishoradan muhimroq: avval raqamga qarang.', '$x^3$ va $x^4$ grafiklarini eslang.'],
    },
    inside: {
      rule: R`a < x_0 < b`, exIn: [R`$x = -2;\ 2$, отрезок $[0; 3]$`, R`$x = -2,\ 2$, segment $[0, 3]$`, R`$x = -2;\ 2$, kesma $[0; 3]$`], ex: [R`x_0 = 2`],
      ru: ['Точки внутри множества', 'Критические точки, которые участвуют в задаче.', ['Сравните каждую точку с левым и правым концом.', 'Оставьте только те, что между ними.'], 'Точка вне отрезка может дать самое большое число, но в ответ не входит.', 'Сравните каждую точку с концами.'],
      en: ['Points inside the set', 'The critical points that take part in the problem.', ['Compare every point with the left and the right end.', 'Keep only those between them.'], 'A point outside the segment may give the largest number, but it is not part of the answer.', 'Compare every point with the ends.'],
      uz: ['To‘plam ichidagi nuqtalar', 'Masalada qatnashadigan kritik nuqtalar.', ['Har bir nuqtani chap va o‘ng uch bilan solishtiring.', 'Faqat ular orasidagilarini qoldiring.'], 'Kesmadan tashqaridagi nuqta eng katta sonni berishi mumkin, lekin javobga kirmaydi.', 'Har bir nuqtani uchlar bilan solishtiring.'],
    },
    endLim: {
      rule: R`\lim_{x \to +\infty} f(x),\quad \lim_{x \to a^{+}} f(x)`, exIn: R`$f(x) = x + \frac1x,\ x \to 0^{+}$`, ex: [R`x \to 0,\ \frac1x \to +\infty \;\Rightarrow\; +\infty`],
      ru: ['Предел у границы', 'К чему идут значения у края, который в множество не входит.', ['Посмотрите, к чему идёт каждое слагаемое.', 'При $x \\to \\infty$ главное — старшая степень или экспонента.', 'Бесконечность пишут со знаком.'], 'Предел — не значение: функция может его так и не принять.', 'Подставьте число совсем рядом с границей и посмотрите на порядок величины.'],
      en: ['The limit at the border', 'Where the values go near an edge that does not belong to the set.', ['See where every term goes.', 'As $x \\to \\infty$ the highest power or the exponential dominates.', 'Infinity is written with a sign.'], 'A limit is not a value: the function may never take it.', 'Substitute a number very close to the border and see the order of magnitude.'],
      uz: ['Chegaradagi limit', 'To‘plamga kirmaydigan chetda qiymatlar qayerga boradi.', ['Har bir had qayerga borishiga qarang.', '$x \\to \\infty$ da eng yuqori daraja yoki eksponenta asosiy.', 'Cheksizlik ishorasi bilan yoziladi.'], 'Limit — qiymat emas: funksiya uni hech qachon qabul qilmasligi mumkin.', 'Chegaraga juda yaqin sonni qo‘yib, kattalik tartibiga qarang.'],
    },
    sup: {
      rule: R`\sup f = \min\{\,M:\ f(x) \le M\,\}`, exIn: R`$f(x) = \operatorname{arctg} x$`, ex: [R`\sup f = \frac{\pi}{2}`],
      ru: ['Точная верхняя граница', 'Самое маленькое число, выше которого функция не поднимается. Если она растёт без предела — это +∞.', ['Соберите значения в точках и пределы у краёв.', 'Возьмите самое большое из них.'], 'Граница может быть пределом, а не значением.', 'Сравните все значения и пределы вместе.'],
      en: ['The least upper bound', 'The smallest number that the function never exceeds. If it grows without bound, it is +∞.', ['Collect the values at the points and the limits at the borders.', 'Take the largest of them.'], 'The bound may be a limit rather than a value.', 'Compare all values and limits together.'],
      uz: ['Aniq yuqori chegara', 'Funksiya undan oshmaydigan eng kichik son. Cheksiz o‘ssa — bu +∞.', ['Nuqtalardagi qiymatlar va chetlardagi limitlarni yig‘ing.', 'Ularning eng kattasini oling.'], 'Chegara qiymat emas, limit bo‘lishi mumkin.', 'Barcha qiymat va limitlarni birga solishtiring.'],
    },
    inf: {
      rule: R`\inf f = \max\{\,m:\ f(x) \ge m\,\}`, exIn: R`$f(x) = e^{x}$`, ex: [R`\inf f = 0`],
      ru: ['Точная нижняя граница', 'Самое большое число, ниже которого функция не опускается. Если она падает без предела — это −∞.', ['Соберите значения в точках и пределы у краёв.', 'Возьмите самое маленькое из них.'], 'Показательная функция подходит к нулю сколь угодно близко, но нулю не равна.', 'Сравните все значения и пределы вместе.'],
      en: ['The greatest lower bound', 'The largest number that the function never goes below. If it falls without bound, it is −∞.', ['Collect the values at the points and the limits at the borders.', 'Take the smallest of them.'], 'An exponential comes as close to zero as you like but never equals it.', 'Compare all values and limits together.'],
      uz: ['Aniq quyi chegara', 'Funksiya undan pastga tushmaydigan eng katta son. Cheksiz kamaysa — bu −∞.', ['Nuqtalardagi qiymatlar va chetlardagi limitlarni yig‘ing.', 'Ularning eng kichigini oling.'], 'Ko‘rsatkichli funksiya nolga istalgancha yaqinlashadi, lekin nolga teng emas.', 'Barcha qiymat va limitlarni birga solishtiring.'],
    },
    attained: {
      rule: R`f(x_0) = \sup f`, exIn: R`$f(x) = e^{x},\ \inf f = 0$`, ex: [R`e^{x} \ne 0`],
      ru: ['Достигается ли граница', 'Есть ли в множестве точка, где функция равна границе. Только тогда это максимум или минимум.', ['Граница — значение в точке? Тогда достигается.', 'Граница — только предел или бесконечность? Тогда нет.'], 'Бесконечность не достигается никогда.', 'Найдите точку, в которой функция равна этой границе.'],
      en: ['Is the bound attained', 'Whether the set has a point where the function equals the bound. Only then is it a maximum or a minimum.', ['Is the bound a value at a point? Then it is attained.', 'Is the bound only a limit or infinity? Then it is not.'], 'Infinity is never attained.', 'Look for a point where the function equals this bound.'],
      uz: ['Chegaraga erishiladimi', 'To‘plamda funksiya chegaraga teng bo‘ladigan nuqta bormi. Faqat shunda bu maksimum yoki minimum.', ['Chegara — nuqtadagi qiymatmi? Unda erishiladi.', 'Faqat limit yoki cheksizlikmi? Unda yo‘q.'], 'Cheksizlikka hech qachon erishilmaydi.', 'Funksiya shu chegaraga teng bo‘ladigan nuqtani qidiring.'],
    },
    dfp: {
      rule: R`(a x^2 + b x)' = 2 a x + b`, exIn: R`$f(x) = x^3 + a x + b$`, ex: [R`f'(x) = 3x^2 + a`],
      ru: ['Производная с параметрами', 'Обычная производная по x: буквы a и b — постоянные.', ['Продифференцируйте каждое слагаемое по x.', 'Множитель a или b оставьте.', 'Слагаемое без x даёт ноль.'], 'Не дифференцируйте по a и b.', 'Проверьте, что буквы остались множителями.'],
      en: ['The derivative with parameters', 'The usual derivative in x: the letters a and b are constants.', ['Differentiate every term in x.', 'Keep the factor a or b.', 'A term without x gives zero.'], 'Do not differentiate with respect to a and b.', 'Check that the letters have stayed as factors.'],
      uz: ['Parametrli hosila', 'x bo‘yicha oddiy hosila: a va b harflari o‘zgarmas.', ['Har bir hadni x bo‘yicha differensiallang.', 'a yoki b ko‘paytuvchini qoldiring.', 'x siz had nol beradi.'], 'a va b bo‘yicha differensiallamang.', 'Harflar ko‘paytuvchi bo‘lib qolganini tekshiring.'],
    },
    condD: {
      rule: R`f'(x_0) = 0`, exIn: R`$f'(x) = 3x^2 + a,\ x_0 = 2$`, ex: [R`f'(2) = 12 + a`],
      ru: ['Условие на производную', 'В точке экстремума гладкой функции производная равна нулю.', ['Подставьте точку вместо x в производную.', 'Буквы оставьте.'], 'Подставляют в $f\'$, а не в $f$.', 'Подставьте точку в производную и приведите подобные.'],
      en: ['The condition on the derivative', 'At an extremum of a smooth function the derivative is zero.', ['Substitute the point for x in the derivative.', 'Keep the letters.'], 'Substitute into $f\'$, not into $f$.', 'Substitute the point into the derivative and collect like terms.'],
      uz: ['Hosilaga shart', 'Silliq funksiyaning ekstremum nuqtasida hosila nolga teng.', ['Hosilada x o‘rniga nuqtani qo‘ying.', 'Harflarni qoldiring.'], '$f$ ga emas, $f\'$ ga qo‘yiladi.', 'Nuqtani hosilaga qo‘yib, o‘xshash hadlarni jamlang.'],
    },
    condV: {
      rule: R`f(x_0) = y_0`, exIn: R`$f(x) = x^3 + a x + b,\ x_0 = 2$`, ex: [R`f(2) = 8 + 2a + b`],
      ru: ['Условие на значение', 'График проходит через заданную точку.', ['Подставьте точку вместо x в саму функцию.', 'Буквы оставьте.'], 'Подставляют в $f$, а не в $f\'$.', 'Подставьте точку в функцию и приведите подобные.'],
      en: ['The condition on the value', 'The graph passes through the given point.', ['Substitute the point for x in the function itself.', 'Keep the letters.'], 'Substitute into $f$, not into $f\'$.', 'Substitute the point into the function and collect like terms.'],
      uz: ['Qiymatga shart', 'Grafik berilgan nuqtadan o‘tadi.', ['Funksiyaning o‘zida x o‘rniga nuqtani qo‘ying.', 'Harflarni qoldiring.'], '$f\'$ ga emas, $f$ ga qo‘yiladi.', 'Nuqtani funksiyaga qo‘yib, o‘xshash hadlarni jamlang.'],
    },
    letter: {
      rule: R`12 + a = 0 \;\Rightarrow\; a = -12`, exIn: R`$12 + a = 0,\quad 8 + 2a + b = 1$`, ex: [R`a = -12`, R`b = 1 - 8 + 24 = 17`],
      ru: ['Значение буквы', 'Число, при котором выполняются все условия.', ['Начните с уравнения, где одна буква.', 'Подставьте найденное в другое.'], 'Перенося слагаемое, меняйте его знак.', 'Подставьте a и b в оба уравнения.'],
      en: ['The value of the letter', 'The number for which all conditions hold.', ['Start with the equation that has one letter.', 'Substitute the result into the other one.'], 'When you move a term, change its sign.', 'Substitute a and b into both equations.'],
      uz: ['Harf qiymati', 'Barcha shartlar bajariladigan son.', ['Bitta harfli tenglamadan boshlang.', 'Topilganini ikkinchisiga qo‘ying.'], 'Hadni ko‘chirganda ishorasini almashtiring.', 'a va b ni ikkala tenglamaga qo‘ying.'],
    },
    link: {
      rule: R`x + 2y = 40 \;\Rightarrow\; y = \frac{40 - x}{2}`, exIn: [R`площадь $xy = 36$`, R`area $xy = 36$`, R`yuza $xy = 36$`], ex: [R`y = \frac{36}{x}`],
      ru: ['Связь двух величин', 'Условие задачи, решённое относительно y.', ['Найдите в условии то, что задано числом.', 'Запишите это равенством с x и y.', 'Выразите y.'], 'Не спешите с Q: сначала используйте то, что дано.', 'Подставьте удобное x и проверьте условие задачи.'],
      en: ['The link between two quantities', 'The condition of the problem solved for y.', ['Find in the problem what is given by a number.', 'Write it as an equality with x and y.', 'Express y.'], 'Do not rush to Q: first use what is given.', 'Substitute a convenient x and check the condition of the problem.'],
      uz: ['Ikki kattalik aloqasi', 'Masala shartining y ga nisbatan yechilgani.', ['Shartda son bilan berilganini toping.', 'Uni x va y li tenglik qilib yozing.', 'y ni ifodalang.'], 'Q ga shoshilmang: avval berilganidan foydalaning.', 'Qulay x ni qo‘yib, masala shartini tekshiring.'],
    },
    target: {
      rule: R`Q(x) = Q(x,\ y(x))`, exIn: R`$Q = xy,\ y = \frac{40 - x}{2}$`, ex: [R`Q(x) = \frac{x(40 - x)}{2}`],
      ru: ['Функция одной переменной', 'Величина, которую нужно сделать наибольшей или наименьшей, записанная только через x.', ['Подставьте выражение для y в формулу Q.', 'Берите его в скобки.'], 'В ответе не должно остаться буквы y.', 'Проверьте скобки вокруг y.'],
      en: ['A function of one variable', 'The quantity to be made greatest or smallest, written only through x.', ['Substitute the expression for y into the formula for Q.', 'Put it in brackets.'], 'No letter y may remain in the answer.', 'Check the brackets around y.'],
      uz: ['Bitta o‘zgaruvchili funksiya', 'Eng katta yoki eng kichik qilinadigan, faqat x orqali yozilgan kattalik.', ['y ifodasini Q formulasiga qo‘ying.', 'Uni qavsga oling.'], 'Javobda y harfi qolmasligi kerak.', 'y atrofidagi qavslarni tekshiring.'],
    },
    domain: {
      rule: R`x > 0,\quad y(x) > 0`, exIn: R`$y = \frac{40 - x}{2}$`, ex: [R`40 - x > 0`, R`0 < x < 40`],
      ru: ['Границы для x', 'Между какими числами x имеет смысл в задаче.', ['Потребуйте, чтобы x был положительным.', 'Потребуйте того же от y.', 'Если сверху ограничения нет, это +∞.'], 'Сами границы обычно соответствуют вырожденному случаю: нулевой площади или объёму.', 'Проверьте, при каком x величина y обращается в ноль.'],
      en: ['The bounds for x', 'Between which numbers x makes sense in the problem.', ['Demand that x be positive.', 'Demand the same of y.', 'If there is no upper restriction, it is +∞.'], 'The bounds themselves usually mean a degenerate case: zero area or volume.', 'Check for which x the quantity y becomes zero.'],
      uz: ['x uchun chegaralar', 'Masalada x qaysi sonlar orasida ma’noga ega.', ['x musbat bo‘lishini talab qiling.', 'y dan ham shuni talab qiling.', 'Yuqoridan cheklov bo‘lmasa, bu +∞.'], 'Chegaralarning o‘zi odatda buzilgan holat: nol yuza yoki hajm.', 'Qaysi x da y nolga aylanishini tekshiring.'],
    },
    bestX: {
      rule: R`Q'(x) = 0`, exIn: R`$Q'(x) = 20 - x$`, ex: [R`x = 20`],
      ru: ['Лучшее x', 'Критическая точка нужного типа внутри области.', ['Возьмите найденную критическую точку.', 'Убедитесь, что её тип подходит под вопрос задачи.'], 'Если точек несколько, сравните значения Q.', 'Вернитесь к критическим точкам и их типам.'],
      en: ['The best x', 'The critical point of the required type inside the domain.', ['Take the critical point found.', 'Make sure its type fits the question.'], 'If there are several points, compare the values of Q.', 'Return to the critical points and their types.'],
      uz: ['Eng yaxshi x', 'Soha ichidagi kerakli turdagi kritik nuqta.', ['Topilgan kritik nuqtani oling.', 'Uning turi masala savoliga mosligiga ishonch hosil qiling.'], 'Nuqtalar bir nechta bo‘lsa, Q qiymatlarini solishtiring.', 'Kritik nuqtalar va ularning turiga qayting.'],
    },
    bestY: {
      rule: R`y(x_0)`, exIn: R`$y = \frac{40 - x}{2},\ x_0 = 20$`, ex: [R`y = 10`],
      ru: ['Второй размер', 'Величина y при лучшем x.', ['Подставьте найденное x в связь из первого шага.'], 'Не подставляйте x в Q: здесь нужна другая формула.', 'Проверьте условие задачи с этими x и y.'],
      en: ['The other size', 'The quantity y for the best x.', ['Substitute the x found into the link from the first step.'], 'Do not substitute x into Q: another formula is needed here.', 'Check the condition of the problem with these x and y.'],
      uz: ['Ikkinchi o‘lcham', 'Eng yaxshi x dagi y kattalik.', ['Topilgan x ni birinchi qadamdagi aloqaga qo‘ying.'], 'x ni Q ga qo‘ymang: bu yerda boshqa formula kerak.', 'Shu x va y bilan masala shartini tekshiring.'],
    },
    bestQ: {
      rule: R`Q(x_0)`, exIn: R`$Q = xy,\ x = 20,\ y = 10$`, ex: [R`Q = 200`],
      ru: ['Лучшее значение', 'То, о чём спрашивает задача: наибольшая или наименьшая величина.', ['Подставьте x и y в формулу Q.'], 'Не путайте размер x и саму величину Q.', 'Посчитайте Q через x и y, а не через одно x: так легче заметить ошибку.'],
      en: ['The best value', 'What the problem asks for: the greatest or the smallest quantity.', ['Substitute x and y into the formula for Q.'], 'Do not confuse the size x and the quantity Q.', 'Compute Q through x and y rather than x alone: a mistake is easier to notice.'],
      uz: ['Eng yaxshi qiymat', 'Masala so‘ragan narsa: eng katta yoki eng kichik kattalik.', ['x va y ni Q formulasiga qo‘ying.'], 'x o‘lchamni va Q kattalikni adashtirmang.', 'Q ni faqat x orqali emas, x va y orqali hisoblang: xatoni payqash osonroq.'],
    },
    part: {
      rule: R`f_x = \frac{\partial f}{\partial x}`, exIn: R`$f = x^2 + 3xy$`, ex: [R`f_x = 2x + 3y`, R`f_y = 3x`],
      ru: ['Частная производная', 'Наклон вдоль одной оси, пока другая переменная неподвижна.', ['Назовите переменную, по которой дифференцируете.', 'Другую считайте числом.'], 'У слагаемого $xy$ производная по x равна y, а не нулю.', 'Проверьте каждое слагаемое: вторая переменная ведёт себя как число.'],
      en: ['The partial derivative', 'The slope along one axis while the other variable stands still.', ['Name the variable you differentiate by.', 'Treat the other one as a number.'], 'The derivative of $xy$ in x is y, not zero.', 'Check every term: the other variable behaves as a number.'],
      uz: ['Xususiy hosila', 'Boshqa o‘zgaruvchi qimirlamay turganda bitta o‘q bo‘ylab qiyalik.', ['Qaysi o‘zgaruvchi bo‘yicha differensiallashni ayting.', 'Boshqasini son deb oling.'], '$xy$ ning x bo‘yicha hosilasi nol emas, y.', 'Har bir hadni tekshiring: ikkinchi o‘zgaruvchi son kabi.'],
    },
    pairs: {
      rule: R`f_x = 0,\quad f_y = 0`, exIn: R`$f_x = 2x - 2,\quad f_y = 2y + 4$`, ex: [R`(1; -2)`],
      ru: ['Критические точки на плоскости', 'Точки, где горизонтальна вся касательная плоскость.', ['Решите оба уравнения вместе.', 'Каждый корень подставьте в другое уравнение.', 'Запишите точки в скобках: (x; y).'], 'Не берите корни уравнений по отдельности: точка должна удовлетворять обоим.', 'Подставьте каждую точку в обе частные производные.'],
      en: ['Critical points on the plane', 'The points where the whole tangent plane is horizontal.', ['Solve both equations together.', 'Substitute every root into the other equation.', 'Write the points in brackets: (x, y).'], 'Do not take the roots of the equations separately: a point must satisfy both.', 'Substitute every point into both partial derivatives.'],
      uz: ['Tekislikdagi kritik nuqtalar', 'Butun urinma tekislik gorizontal bo‘lgan nuqtalar.', ['Ikkala tenglamani birga yeching.', 'Har bir ildizni ikkinchi tenglamaga qo‘ying.', 'Nuqtalarni qavsda yozing: (x; y).'], 'Tenglamalar ildizlarini alohida olmang: nuqta ikkalasini ham qanoatlantirishi kerak.', 'Har bir nuqtani ikkala xususiy hosilaga qo‘ying.'],
    },
    hess: {
      rule: R`f_{xx} = (f_x)_x,\quad f_{yy} = (f_y)_y`, exIn: R`$f_x = 3x^2 - 3y$`, ex: [R`f_{xx} = 6x`],
      ru: ['Вторая производная по оси', 'Изгиб поверхности вдоль одной оси.', ['Возьмите частную производную по этой переменной.', 'Продифференцируйте её по той же переменной.'], 'Слагаемые без этой переменной исчезают.', 'Продифференцируйте ещё раз по той же букве.'],
      en: ['The second derivative along an axis', 'The bend of the surface along one axis.', ['Take the partial derivative in this variable.', 'Differentiate it in the same variable.'], 'Terms without this variable disappear.', 'Differentiate once more in the same letter.'],
      uz: ['O‘q bo‘yicha ikkinchi hosila', 'Sirtning bitta o‘q bo‘ylab egilishi.', ['Shu o‘zgaruvchi bo‘yicha xususiy hosilani oling.', 'Uni yana shu o‘zgaruvchi bo‘yicha differensiallang.'], 'Bu o‘zgaruvchisiz hadlar yo‘qoladi.', 'Yana shu harf bo‘yicha differensiallang.'],
    },
    hessXY: {
      rule: R`f_{xy} = (f_x)_y = (f_y)_x`, exIn: R`$f_x = 3x^2 - 3y$`, ex: [R`f_{xy} = -3`],
      ru: ['Смешанная производная', 'Как наклон по x меняется, когда двигаемся вдоль y.', ['Возьмите $f_x$.', 'Продифференцируйте её по y.', 'Проверьте: $(f_y)_x$ даёт то же самое.'], 'Дифференцируют по разным буквам по очереди.', 'Посчитайте в другом порядке: должно совпасть.'],
      en: ['The mixed derivative', 'How the slope in x changes when we move along y.', ['Take $f_x$.', 'Differentiate it in y.', 'Check: $(f_y)_x$ gives the same.'], 'We differentiate in different letters in turn.', 'Compute in the other order: the results must coincide.'],
      uz: ['Aralash hosila', 'y bo‘ylab yurganda x bo‘yicha qiyalik qanday o‘zgaradi.', ['$f_x$ ni oling.', 'Uni y bo‘yicha differensiallang.', 'Tekshiring: $(f_y)_x$ ham shuni beradi.'], 'Navbat bilan turli harflar bo‘yicha differensiallanadi.', 'Boshqa tartibda hisoblang: mos kelishi kerak.'],
    },
    hessAt: {
      rule: R`A = f_{xx},\quad B = f_{xy},\quad C = f_{yy}`, exIn: [R`$f_{xx} = 6x$, точка $(1; 1)$`, R`$f_{xx} = 6x$, the point $(1, 1)$`, R`$f_{xx} = 6x$, nuqta $(1; 1)$`], ex: [R`A = 6`],
      ru: ['Изгиб в этой точке', 'Вторая производная, посчитанная в критической точке.', ['Подставьте обе координаты точки.'], 'Постоянная вторая производная одинакова во всех точках.', 'Проверьте, какая координата стоит на первом месте.'],
      en: ['The bend at this point', 'The second derivative computed at the critical point.', ['Substitute both coordinates of the point.'], 'A constant second derivative is the same at all points.', 'Check which coordinate comes first.'],
      uz: ['Shu nuqtadagi egilish', 'Kritik nuqtada hisoblangan ikkinchi hosila.', ['Nuqtaning ikkala koordinatasini qo‘ying.'], 'O‘zgarmas ikkinchi hosila barcha nuqtalarda bir xil.', 'Qaysi koordinata birinchi turganini tekshiring.'],
    },
    disc: {
      rule: R`D = AC - B^2`, exIn: R`$A = 6,\ B = -3,\ C = 6$`, ex: [R`D = 36 - 9 = 27`],
      ru: ['Определитель матрицы Гессе', 'Число, которое показывает, согласны ли все направления: все вверх, все вниз или по-разному.', ['Перемножьте A и C.', 'Вычтите квадрат B.'], 'Квадрат отрицательного B положителен, и он вычитается.', 'Посчитайте отдельно AC и B².'],
      en: ['The determinant of the Hessian', 'A number that shows whether all directions agree: all up, all down or different.', ['Multiply A and C.', 'Subtract the square of B.'], 'The square of a negative B is positive, and it is subtracted.', 'Compute AC and B² separately.'],
      uz: ['Gesse matritsasi determinanti', 'Barcha yo‘nalishlar kelishadimi: hammasi yuqoriga, hammasi pastga yoki har xil.', ['A va C ni ko‘paytiring.', 'B kvadratini ayiring.'], 'Manfiy B kvadrati musbat va u ayiriladi.', 'AC va B² ni alohida hisoblang.'],
    },
    type2: {
      rule: [R`D < 0:\ \text{седло};\quad D > 0,\ A > 0:\ \min;\quad D > 0,\ A < 0:\ \max`, R`D < 0:\ \text{saddle};\quad D > 0,\ A > 0:\ \min;\quad D > 0,\ A < 0:\ \max`, R`D < 0:\ \text{egar};\quad D > 0,\ A > 0:\ \min;\quad D > 0,\ A < 0:\ \max`], exIn: R`$D = 27,\ A = 6$`, ex: [R`\min`],
      ru: ['Тип точки поверхности', 'Вершина, дно или седло.', ['Сначала смотрите на знак D.', 'Если D больше нуля — на знак A.'], 'При $A > 0$ и $C > 0$ седло всё равно возможно, если B велико.', 'Начните со знака D.'],
      en: ['The type of a surface point', 'A peak, a bottom or a saddle.', ['First look at the sign of D.', 'If D is positive, look at the sign of A.'], 'With $A > 0$ and $C > 0$ a saddle is still possible if B is large.', 'Start with the sign of D.'],
      uz: ['Sirt nuqtasining turi', 'Cho‘qqi, tub yoki egar.', ['Avval D ishorasiga qarang.', 'D musbat bo‘lsa — A ishorasiga.'], '$A > 0$ va $C > 0$ bo‘lganda ham B katta bo‘lsa, egar bo‘lishi mumkin.', 'D ishorasidan boshlang.'],
    },
    pairsL: {
      rule: R`f_x\,g_y = f_y\,g_x,\quad g = c`, exIn: R`$f = xy,\quad x + y = 6$`, ex: [R`y \cdot 1 = x \cdot 1 \Rightarrow x = y`, R`(3; 3)`],
      ru: ['Точки, где градиенты параллельны', 'Кандидаты на условный экстремум: дальше вдоль линии значение на миг не меняется.', ['Из первых двух равенств исключите λ.', 'Полученную связь x и y подставьте в условие.', 'Запишите все точки.'], 'Точка обязана лежать на линии условия: проверьте $g = c$.', 'Подставьте каждую точку в условие $g = c$.'],
      en: ['Points where the gradients are parallel', 'Candidates for a constrained extremum: along the line the value stops changing for a moment.', ['Eliminate λ from the first two equalities.', 'Substitute the relation of x and y into the constraint.', 'Write all points.'], 'A point must lie on the constraint line: check $g = c$.', 'Substitute every point into the constraint $g = c$.'],
      uz: ['Gradiyentlar parallel nuqtalar', 'Shartli ekstremumga nomzodlar: chiziq bo‘ylab qiymat bir lahza o‘zgarmaydi.', ['Dastlabki ikki tenglikdan λ ni yo‘qoting.', 'x va y ning topilgan aloqasini shartga qo‘ying.', 'Barcha nuqtalarni yozing.'], 'Nuqta shart chizig‘ida yotishi shart: $g = c$ ni tekshiring.', 'Har bir nuqtani $g = c$ shartga qo‘ying.'],
    },
    lambda: {
      rule: R`\lambda = \frac{f_x}{g_x} = \frac{f_y}{g_y}`, exIn: R`$f_x = 3,\ g_x = 1$`, ex: [R`\lambda = 3`],
      ru: ['Множитель Лагранжа', 'Во сколько раз градиент функции длиннее градиента условия. Он же — цена условия: на сколько вырастет ответ, если c увеличить на 1.', ['Посчитайте $f_x$ и $g_x$ в точке.', 'Разделите первое на второе.'], 'Делят производную функции на производную условия, а не наоборот.', 'Проверьте вторым равенством: $f_y = \\lambda g_y$.'],
      en: ['The Lagrange multiplier', 'How many times the gradient of the function is longer than that of the constraint. It is also the price of the constraint: how much the answer grows if c grows by 1.', ['Compute $f_x$ and $g_x$ at the point.', 'Divide the first by the second.'], 'The derivative of the function is divided by that of the constraint, not the other way round.', 'Check with the other equality: $f_y = \\lambda g_y$.'],
      uz: ['Lagranj ko‘paytuvchisi', 'Funksiya gradiyenti shart gradiyentidan necha marta uzun. U shartning narxi ham: c 1 ga ortsa, javob qancha o‘sadi.', ['Nuqtada $f_x$ va $g_x$ ni hisoblang.', 'Birinchisini ikkinchisiga bo‘ling.'], 'Funksiya hosilasi shart hosilasiga bo‘linadi, aksincha emas.', 'Ikkinchi tenglik bilan tekshiring: $f_y = \\lambda g_y$.'],
    },
    condM: {
      rule: R`\max_{g = c} f,\quad \min_{g = c} f`, exIn: R`$f = xy,\quad x + y = 6$`, ex: [R`f(3; 3) = 9`, R`f(10; -4) = -40`],
      ru: ['Условный экстремум', 'Наибольшее или наименьшее значение на линии условия.', ['Сравните значения в найденных точках.', 'Если линия бесконечна, проверьте далёкую точку.', 'Экстремума нет — напишите «нет».'], 'Одна найденная точка не может быть сразу и максимумом, и минимумом: на бесконечной линии один из них отсутствует.', 'Возьмите на линии условия любую другую точку и сравните.'],
      en: ['The constrained extremum', 'The greatest or the smallest value on the constraint line.', ['Compare the values at the points found.', 'If the line is infinite, check a distant point.', 'If there is no extremum, write “none”.'], 'A single point cannot be both a maximum and a minimum: on an infinite line one of them is missing.', 'Take any other point on the constraint line and compare.'],
      uz: ['Shartli ekstremum', 'Shart chizig‘idagi eng katta yoki eng kichik qiymat.', ['Topilgan nuqtalardagi qiymatlarni solishtiring.', 'Chiziq cheksiz bo‘lsa, uzoq nuqtani tekshiring.', 'Ekstremum bo‘lmasa, «yo‘q» deb yozing.'], 'Topilgan yagona nuqta birdaniga ham maksimum, ham minimum bo‘la olmaydi: cheksiz chiziqda ulardan biri yo‘q.', 'Shart chizig‘ida boshqa istalgan nuqtani olib, solishtiring.'],
    },
  };

  const FHELP = { ru: {}, en: {}, uz: {} };
  const NUDGE = { ru: {}, en: {}, uz: {} };
  // в английском координаты и списки — через запятую: «;\ », «(3; 3)», «\{5;\ 1\}»
  const dotEn = (lg, s) => (lg === 'en' ? String(s).replace(/\{,\}/g, '.').replace(/;\\ /g, ',\\ ').replace(/([(\[]?-?[\w]+); (?=-?\w+[)\]])/g, '$1, ') : s);
  const pick = (v, i) => (Array.isArray(v) ? v[i] : v);
  Object.keys(F).forEach((k) => LG.forEach((lg, i) => {
    const q = F[k];
    const [t, what, how, err, nudge] = q[lg];
    FHELP[lg][k] = { t, what, rule: dotEn(lg, pick(q.rule, i)), how, exIn: dotEn(lg, pick(q.exIn, i)), ex: q.ex.map((x) => dotEn(lg, x)), err };
    NUDGE[lg][k] = nudge;
  }));
  MC.extTexts = MC.extTexts || {};
  Object.assign(MC.extTexts, { FHELP, NUDGE });
})(typeof window !== 'undefined' ? window : globalThis);
