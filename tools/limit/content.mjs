/* Тексты страниц «Предел» по составляющим (trainers/limit/<slug>/) на трёх языках — [ru, en, uz].
 * Страницы собирает tools/limit_parts.mjs. Формулы — с десятичной точкой и \tan: запись языка ставит сборщик.
 * h.lm(f, a) — «lim … = значение»: значение считает движок (series.js), поэтому пределы в таблицах не расходятся с тренажёром.
 *   d — вводный абзац; idea — {h, p: [абзацы], f?: формула}; plan — порядок действий; sheet — {head, rows}; miss — [что пишут, почему неверно, как правильно].
 */
const R = String.raw;
export default (h) => {
  const { lm } = h;
  const T = (ru, en, uz) => [ru, en, uz];
  return {
    look: {
      d: T('Самый честный способ увидеть предел — посчитать. Возьмите точки всё ближе к $a$ слева и справа и посмотрите, к какому числу идут значения. Здесь вы научитесь составлять такую таблицу, читать её и понимать, когда ей нельзя верить.', 'The most honest way to see a limit is to compute. Take points closer and closer to $a$ on the left and on the right and see which number the values approach. Here you learn to build such a table, to read it and to know when it must not be trusted.', 'Limitni ko‘rishning eng halol yo‘li — hisoblash. $a$ ga chapdan va o‘ngdan tobora yaqin nuqtalarni oling va qiymatlar qaysi songa borishini kuzating. Bu yerda shunday jadval tuzish, uni o‘qish va qachon unga ishonib bo‘lmasligini o‘rganasiz.'),
      idea: { h: T('Соседи точки, а не сама точка', 'The neighbours of the point, not the point itself', 'Nuqtaning o‘zi emas, qo‘shnilari'), p: [
        T('Функция $\\frac{x^2 - 1}{x - 1}$ в точке $1$ не определена. Но в точке $1.01$ она равна $2.01$, в точке $1.001$ — $2.001$. Число $2$ в таблице ни разу не появилось, и всё же видно, что значения идут к нему.', 'The function $\\frac{x^2 - 1}{x - 1}$ is undefined at $1$. But at $1.01$ it equals $2.01$, at $1.001$ it equals $2.001$. The number $2$ never appears in the table, and still it is clear that the values go to it.', '$\\frac{x^2 - 1}{x - 1}$ funksiya $1$ nuqtada aniqlanmagan. Lekin $1.01$ da u $2.01$ ga, $1.001$ da $2.001$ ga teng. $2$ soni jadvalda biror marta ham chiqmadi, shunga qaramay qiymatlar unga borishi ko‘rinib turibdi.'),
        T('Таблица подсказывает ответ, но не доказывает его: между выбранными точками функция может вести себя как угодно. Поэтому таблица — первый шаг и проверка в конце, а не замена решению.', 'A table suggests the answer but does not prove it: between the chosen points the function may do anything. So a table is the first step and the final check, not a replacement for a solution.', 'Jadval javobni ko‘rsatadi, lekin isbotlamaydi: tanlangan nuqtalar orasida funksiya istalgancha o‘zgarishi mumkin. Shuning uchun jadval — birinchi qadam va oxirgi tekshiruv, yechimning o‘rnini bosmaydi.'),
      ] },
      plan: [
        T('Возьмите $h = 0.1,\\ 0.01,\\ 0.001$.', 'Take $h = 0.1,\\ 0.01,\\ 0.001$.', '$h = 0.1,\\ 0.01,\\ 0.001$ ni oling.'),
        T('Посчитайте $f(a - h)$ и $f(a + h)$ — отдельно для каждой стороны.', 'Compute $f(a - h)$ and $f(a + h)$, separately for each side.', '$f(a - h)$ va $f(a + h)$ ni har bir tomon uchun alohida hisoblang.'),
        T('Посмотрите, какие цифры перестали меняться: они уже принадлежат ответу.', 'See which digits have stopped changing: they already belong to the answer.', 'Qaysi raqamlar o‘zgarishdan to‘xtaganiga qarang: ular endi javobga tegishli.'),
        T('Сравните стороны. Одно и то же число — это кандидат в пределы.', 'Compare the sides. The same number is a candidate for the limit.', 'Tomonlarni solishtiring. Bir xil son — limitga nomzod.'),
        T('Проверьте себя числом не из круглых точек: у колебаний круглые точки обманывают.', 'Check with a point that is not round: with oscillations round points deceive.', 'Yaxlit bo‘lmagan nuqtada tekshiring: tebranishlarda yaxlit nuqtalar aldaydi.'),
      ],
      sheet: { head: [T('Что видно в таблице', 'What the table shows', 'Jadvalda nima ko‘rinadi'), T('Что это значит', 'What it means', 'Bu nimani anglatadi'), T('Пример', 'Example', 'Misol')], rows: [
        [T('обе стороны идут к одному числу', 'both sides go to one number', 'ikkala tomon bitta songa boradi'), T('похоже, предел есть', 'the limit seems to exist', 'limit bor ko‘rinadi'), lm('sin(x)/x', '0')],
        [T('стороны идут к разным числам', 'the sides go to different numbers', 'tomonlar har xil songa boradi'), T('общего предела нет', 'there is no common limit', 'umumiy limit yo‘q'), R`$\dfrac{|x|}{x},\ x \to 0$`],
        [T('значения растут в $100$ раз на каждом шаге', 'the values grow $100$ times on every step', 'qiymatlar har qadamda $100$ marta o‘sadi'), T('бесконечность, как у $\\frac{1}{h^2}$', 'infinity, like $\\frac{1}{h^2}$', 'cheksizlik, $\\frac{1}{h^2}$ kabi'), lm('1/(x-2)^2', '2')],
        [T('значения прыгают и не успокаиваются', 'the values jump and do not settle', 'qiymatlar sakraydi va tinchlanmaydi'), T('колебания, предела нет', 'oscillations, there is no limit', 'tebranish, limit yo‘q'), R`$\sin\dfrac1x,\ x \to 0$`],
      ] },
      miss: [
        [T('подставить только саму точку $a$', 'substituting only the point $a$ itself', 'faqat $a$ nuqtaning o‘zini qo‘yish'), T('предел не зависит от значения в точке, а его может и не быть', 'the limit does not depend on the value at the point, which may not even exist', 'limit nuqtadagi qiymatga bog‘liq emas, u umuman bo‘lmasligi ham mumkin'), T('считать в соседних точках', 'compute at the neighbouring points', 'qo‘shni nuqtalarda hisoblash')],
        [T('смотреть с одной стороны', 'looking from one side only', 'faqat bir tomondan qarash'), T('вторая сторона может дать другое число', 'the other side may give another number', 'ikkinchi tomon boshqa son berishi mumkin'), T('две таблицы: слева и справа', 'two tables: left and right', 'ikkita jadval: chap va o‘ng')],
        [T('брать $h = 10^{-12}$ «для точности»', 'taking $h = 10^{-12}$ “to be exact”', '«aniqroq» bo‘lsin deb $h = 10^{-12}$ olish'), T('у калькулятора кончаются знаки, и ошибка растёт', 'the calculator runs out of digits, and the error grows', 'kalkulyatorda raqamlar tugaydi va xato o‘sadi'), T('остановиться около $10^{-4}$', 'stop near $10^{-4}$', '$10^{-4}$ atrofida to‘xtash')],
      ],
    },
    algebra: {
      d: T('Подстановка дала $\\frac00$ — значит, сверху и снизу спрятан один и тот же множитель, который и мешает. Найдите его и сократите. Здесь вы отработаете разложение на множители и умножение на сопряжённое, по одному шагу за раз.', 'Substitution gave $\\frac00$: the same factor is hidden on the top and on the bottom, and it is in the way. Find it and cancel it. Here you practise factoring and multiplying by the conjugate, one step at a time.', 'Qo‘yish $\\frac00$ berdi — demak, surat va maxrajda bitta ko‘paytuvchi yashiringan va u xalaqit beryapti. Uni toping va qisqartiring. Bu yerda ko‘paytuvchilarga ajratish va qo‘shma ifodaga ko‘paytirishni birma-bir mashq qilasiz.'),
      idea: { h: T('Общий множитель, который мешает', 'The common factor in the way', 'Xalaqit berayotgan umumiy ko‘paytuvchi'), p: [
        T('Если многочлен равен нулю в точке $a$, он делится на $x - a$. Ноль сверху и ноль снизу означают, что $x - a$ есть в обеих частях дроби.', 'If a polynomial is zero at $a$, it is divisible by $x - a$. A zero on the top and a zero on the bottom mean that $x - a$ is in both parts of the fraction.', 'Agar ko‘phad $a$ nuqtada nolga teng bo‘lsa, u $x - a$ ga bo‘linadi. Suratda ham, maxrajda ham nol — $x - a$ kasrning ikkala qismida bor degani.'),
        T('Сокращать на $x - a$ можно: предел смотрит на точки рядом с $a$, а там $x - a \\ne 0$. После сокращения остаётся другая функция. Она совпадает с прежней везде, кроме самой точки, и предел у них один.', 'Cancelling $x - a$ is allowed: the limit looks at points next to $a$, where $x - a \\ne 0$. After cancelling another function remains. It equals the old one everywhere except the point itself, so they share the limit.', '$x - a$ ga qisqartirish mumkin: limit $a$ yonidagi nuqtalarga qaraydi, u yerda $x - a \\ne 0$. Qisqartirgandan keyin boshqa funksiya qoladi. U avvalgisiga nuqtaning o‘zidan tashqari hamma joyda teng, shuning uchun limiti ham bir xil.'),
      ], f: R`\frac{x^2 - 9}{x - 3} = \frac{(x - 3)(x + 3)}{x - 3} = x + 3 \to 6 \qquad (x \to 3)` },
      plan: [
        T('Подставьте $a$ и убедитесь, что вышло $\\frac00$.', 'Substitute $a$ and make sure you get $\\frac00$.', '$a$ ni qo‘ying va $\\frac00$ chiqqaniga ishonch hosil qiling.'),
        T('Многочлены разложите: один множитель уже известен, это $x - a$.', 'Factor the polynomials: one factor is known already, it is $x - a$.', 'Ko‘phadlarni ajrating: bitta ko‘paytuvchi ma’lum, u $x - a$.'),
        T('Если есть разность с корнем, умножьте верх и низ на сопряжённое.', 'If there is a difference with a root, multiply the top and the bottom by the conjugate.', 'Ildizli ayirma bo‘lsa, surat va maxrajni qo‘shma ifodaga ko‘paytiring.'),
        T('Сократите $x - a$ и подставьте точку снова. Опять $\\frac00$ — повторите.', 'Cancel $x - a$ and substitute the point again. If it is $\\frac00$ again, repeat.', '$x - a$ ni qisqartiring va nuqtani yana qo‘ying. Yana $\\frac00$ chiqsa, takrorlang.'),
      ],
      sheet: { head: [T('Что видно', 'What you see', 'Nima ko‘rinadi'), T('Чем разложить', 'The identity', 'Ayniyat'), T('Пример', 'Example', 'Misol')], rows: [
        [T('разность квадратов', 'a difference of squares', 'kvadratlar ayirmasi'), '$x^2 - a^2 = (x - a)(x + a)$', lm('(x^2-25)/(x-5)', '5')],
        [T('разность кубов', 'a difference of cubes', 'kublar ayirmasi'), '$x^3 - a^3 = (x - a)(x^2 + ax + a^2)$', lm('(x^3-8)/(x-2)', '2')],
        [T('квадратный трёхчлен', 'a quadratic trinomial', 'kvadrat uchhad'), '$x^2 + px + q = (x - x_1)(x - x_2)$', lm('(x^2-5x+6)/(x-2)', '2')],
        [T('разность с корнем', 'a difference with a root', 'ildizli ayirma'), R`$(\sqrt{u} - b)(\sqrt{u} + b) = u - b^2$`, lm('(sqrt(x+4)-2)/x', '0')],
      ] },
      miss: [
        [R`$\dfrac00 = 0$ ; $\dfrac00 = 1$`, T('по этой записи ответа не видно: он может быть любым', 'this expression does not reveal the answer: it may be anything', 'bu yozuvdan javob ko‘rinmaydi: u har qanday bo‘lishi mumkin'), T('преобразовать дробь', 'transform the fraction', 'kasrni almashtirish')],
        [R`$\dfrac{x^2 - 9}{x - 3} = x - 3$`, T('сократили слагаемые, а не множители', 'terms were cancelled instead of factors', 'ko‘paytuvchi emas, qo‘shiluvchilar qisqartirilgan'), R`$\dfrac{(x - 3)(x + 3)}{x - 3} = x + 3$`],
        [R`$(\sqrt{x + 4} - 2)(\sqrt{x + 4} + 2) = x + 4 - 2$`, T('второе число тоже возводится в квадрат', 'the second number is squared too', 'ikkinchi son ham kvadratga oshiriladi'), '$x + 4 - 2^2 = x$'],
        [T('умножить на сопряжённое только верх', 'multiplying only the top by the conjugate', 'faqat suratni qo‘shma ifodaga ko‘paytirish'), T('дробь изменилась', 'the fraction has changed', 'kasr o‘zgarib qoldi'), T('умножить и верх, и низ', 'multiply both the top and the bottom', 'suratni ham, maxrajni ham ko‘paytirish')],
      ],
    },
    sides: {
      d: T('К точке можно подойти слева и справа, и ответы бывают разными. Здесь вы научитесь выбирать нужную формулу, находить знак бесконечности, раскрывать модуль, называть вид разрыва и подбирать параметр, при котором разрыва нет.', 'A point can be approached from the left and from the right, and the answers may differ. Here you learn to choose the right formula, to find the sign of infinity, to open an absolute value, to name the type of a discontinuity and to choose a parameter that removes it.', 'Nuqtaga chapdan ham, o‘ngdan ham kelish mumkin, javoblar esa har xil bo‘ladi. Bu yerda kerakli formulani tanlash, cheksizlik ishorasini topish, modulni ochish, uzilish turini aytish va uzilishsiz parametrni topishni o‘rganasiz.'),
      idea: { h: T('Два предела вместо одного', 'Two limits instead of one', 'Bitta o‘rniga ikkita limit'), p: [
        T('Запись $x \\to a^-$ разрешает только точки левее $a$, запись $x \\to a^+$ — только правее. Общий предел существует, когда оба односторонних — одно и то же число.', 'The notation $x \\to a^-$ allows only points to the left of $a$, and $x \\to a^+$ only points to the right. The common limit exists when both one-sided limits are the same number.', '$x \\to a^-$ yozuvi faqat $a$ dan chapdagi, $x \\to a^+$ esa faqat o‘ngdagi nuqtalarga ruxsat beradi. Umumiy limit ikkala bir tomonli limit bitta son bo‘lganda mavjud.'),
        T('Значение $f(a)$ — третье, отдельное число. Функция непрерывна, если все три совпали. Если не совпали, то по тому, что именно разошлось, называют вид разрыва.', 'The value $f(a)$ is a third, separate number. The function is continuous if all the three agree. If they do not, the type of discontinuity is named by what exactly differs.', '$f(a)$ qiymat — uchinchi, alohida son. Uchalasi teng bo‘lsa, funksiya uzluksiz. Teng bo‘lmasa, aynan nima farq qilishiga qarab uzilish turi aytiladi.'),
      ], f: R`\lim_{x \to a^-} f(x) = \lim_{x \to a^+} f(x) = f(a)` },
      plan: [
        T('Найдите точку стыка: где меняется формула, обнуляется знаменатель или модуль.', 'Find the junction point: where the formula changes or a denominator or an absolute value becomes zero.', 'Tutashish nuqtasini toping: formula o‘zgaradigan, maxraj yoki modul nolga aylanadigan joy.'),
        T('Посчитайте предел слева, пользуясь только левой формулой.', 'Compute the left limit using only the left formula.', 'Chap limitni faqat chap formula bilan hisoblang.'),
        T('Посчитайте предел справа, пользуясь только правой.', 'Compute the right limit using only the right one.', 'O‘ng limitni faqat o‘ng formula bilan hisoblang.'),
        T('Сравните стороны между собой, а затем — со значением в точке.', 'Compare the sides with each other and then with the value at the point.', 'Tomonlarni o‘zaro, keyin nuqtadagi qiymat bilan solishtiring.'),
      ],
      sheet: { head: [T('Слева и справа', 'Left and right', 'Chapda va o‘ngda'), T('Значение в точке', 'The value at the point', 'Nuqtadagi qiymat'), T('Название', 'The name', 'Nomi'), T('Можно ли исправить', 'Can it be repaired', 'Tuzatish mumkinmi')], rows: [
        [T('одно число', 'one number', 'bitta son'), T('то же число', 'the same number', 'o‘sha son'), T('непрерывна', 'continuous', 'uzluksiz'), T('исправлять нечего', 'nothing to repair', 'tuzatadigan narsa yo‘q')],
        [T('одно число', 'one number', 'bitta son'), T('другое или нет', 'another one or none', 'boshqa yoki yo‘q'), T('устранимый разрыв', 'removable discontinuity', 'bartaraf etiladigan uzilish'), T('да: задать $f(a)$ равным пределу', 'yes: set $f(a)$ equal to the limit', 'ha: $f(a)$ ni limitga tenglash')],
        [T('два разных числа', 'two different numbers', 'ikki xil son'), T('любое', 'any', 'istalgan'), T('скачок', 'jump', 'sakrash'), T('нет', 'no', 'yo‘q')],
        [T('хотя бы с одной стороны числа нет', 'on at least one side there is no number', 'kamida bir tomonda son yo‘q'), T('любое', 'any', 'istalgan'), T('разрыв второго рода', 'discontinuity of the second kind', 'ikkinchi tur uzilish'), T('нет', 'no', 'yo‘q')],
      ] },
      miss: [
        [T('взять среднее двух сторон', 'taking the average of the two sides', 'ikki tomon o‘rtachasini olish'), T('рядом с точкой нет значений, близких к среднему', 'near the point there are no values close to the average', 'nuqta yaqinida o‘rtachaga yaqin qiymatlar yo‘q'), T('ответ «предела нет»', 'the answer is “no limit”', 'javob — «limit yo‘q»')],
        [T('назвать пределом $f(a)$', 'calling $f(a)$ the limit', '$f(a)$ ni limit deb aytish'), T('точку можно передвинуть, а предел не изменится', 'the point may be moved, and the limit does not change', 'nuqtani surish mumkin, limit esa o‘zgarmaydi'), T('смотреть на стороны', 'look at the sides', 'tomonlarga qarash')],
        [R`$\lim\limits_{x \to 0} \dfrac1x = \infty$`, T('слева $-\\infty$, справа $+\\infty$', '$-\\infty$ on the left, $+\\infty$ on the right', 'chapda $-\\infty$, o‘ngda $+\\infty$'), T('писать каждую сторону отдельно', 'write each side separately', 'har bir tomonni alohida yozish')],
        [R`$|x| = x$`, T('при $x < 0$ модуль меняет знак', 'for $x < 0$ the absolute value changes the sign', '$x < 0$ da modul ishorani o‘zgartiradi'), R`$|x| = -x,\ x < 0$`],
      ],
    },
    infty: {
      d: T('Когда $x$ растёт без границы, в сумме остаётся заметным только самое быстрое слагаемое. Здесь вы отработаете старшие степени, корни при $x \\to +\\infty$ и $x \\to -\\infty$, разность $\\infty - \\infty$ и гонку логарифма, степени и экспоненты.', 'When $x$ grows without a bound, only the fastest term of a sum remains visible. Here you practise the leading powers, roots for $x \\to +\\infty$ and $x \\to -\\infty$, the difference $\\infty - \\infty$ and the race between a logarithm, a power and an exponential.', '$x$ chegarasiz o‘sganda yig‘indida faqat eng tez had sezilib qoladi. Bu yerda bosh darajalar, $x \\to +\\infty$ va $x \\to -\\infty$ dagi ildizlar, $\\infty - \\infty$ ayirma hamda logarifm, daraja va eksponenta poygasini mashq qilasiz.'),
      idea: { h: T('Остаётся самый быстрый', 'The fastest one remains', 'Eng tezi qoladi'), p: [
        T('В сумме $x^2 + 10x + 100$ при $x = 1000$ квадрат равен миллиону, а остальное — десяти тысячам с небольшим, то есть примерно одному проценту. При $x = 10^6$ их доля уже одна стотысячная. Поэтому на бесконечности многочлен можно заменить старшим членом.', 'In the sum $x^2 + 10x + 100$ at $x = 1000$ the square is a million, and the rest is a little over ten thousand, that is about one percent. At $x = 10^6$ their share is one hundred-thousandth. So at infinity a polynomial may be replaced with its leading term.', '$x^2 + 10x + 100$ yig‘indida $x = 1000$ bo‘lganda kvadrat bir millionga, qolgani o‘n mingdan sal ko‘proqqa teng, ya’ni taxminan bir foiz. $x = 10^6$ da ularning ulushi yuz mingdan bir. Shuning uchun cheksizlikda ko‘phadni bosh hadiga almashtirish mumkin.'),
        T('Тот же вывод строго: поделите верх и низ на старшую степень. Все дроби вида $\\frac{c}{x^n}$ уйдут в ноль, а то, что осталось, и есть ответ.', 'The same conclusion rigorously: divide the top and the bottom by the highest power. All fractions of the form $\\frac{c}{x^n}$ go to zero, and what remains is the answer.', 'Xuddi shu xulosa qat’iy: surat va maxrajni eng yuqori darajaga bo‘ling. $\\frac{c}{x^n}$ ko‘rinishidagi barcha kasrlar nolga ketadi, qolgani — javob.'),
      ], f: R`\ln x \ \ll\ x^{p} \ \ll\ e^{x} \qquad (x \to +\infty,\ p > 0)` },
      plan: [
        T('Найдите старший член сверху и снизу. Корень считайте за половину степени.', 'Find the leading terms on the top and on the bottom. A root counts as half of the power.', 'Surat va maxrajdagi bosh hadlarni toping. Ildizni darajaning yarmi deb hisoblang.'),
        T('Сравните степени: меньше сверху — $0$, равны — отношение коэффициентов, больше — бесконечность.', 'Compare the powers: a lower one on the top gives $0$, equal ones give the ratio of the coefficients, a higher one gives infinity.', 'Darajalarni solishtiring: suratda kichik — $0$, teng — koeffitsiyentlar nisbati, katta — cheksizlik.'),
        T('При $x \\to -\\infty$ проверьте знаки: $\\sqrt{x^2} = -x$, нечётные степени отрицательны.', 'For $x \\to -\\infty$ check the signs: $\\sqrt{x^2} = -x$, odd powers are negative.', '$x \\to -\\infty$ da ishoralarni tekshiring: $\\sqrt{x^2} = -x$, toq darajalar manfiy.'),
        T('Для $\\infty - \\infty$ сначала сделайте дробь: сопряжённое или общий знаменатель.', 'For $\\infty - \\infty$ make a fraction first: use the conjugate or a common denominator.', '$\\infty - \\infty$ uchun avval kasr hosil qiling: qo‘shma ifoda yoki umumiy maxraj.'),
      ],
      sheet: { head: [T('Что дано', 'What is given', 'Nima berilgan'), T('Ответ', 'The answer', 'Javob'), T('Пример', 'Example', 'Misol')], rows: [
        [T('степень сверху меньше', 'the power on the top is lower', 'suratda daraja kichik'), '$0$', lm('(5x+7)/(2x^2-x)', 'inf')],
        [T('степени равны', 'the powers are equal', 'darajalar teng'), T('отношение коэффициентов', 'the ratio of the coefficients', 'koeffitsiyentlar nisbati'), lm('(6x^2-x)/(2x^2+3)', 'inf')],
        [T('степень сверху больше', 'the power on the top is higher', 'suratda daraja katta'), R`$\pm\infty$`, lm('x^3/(x^2+1)', '-inf')],
        [T('корень при $x \\to -\\infty$', 'a root for $x \\to -\\infty$', '$x \\to -\\infty$ da ildiz'), T('знак минус', 'a minus sign', 'minus ishora'), lm('sqrt(4x^2+3)/(x+5)', '-inf')],
        [R`$\sqrt{x^2 + bx} - x$`, R`$\dfrac{b}{2}$`, lm('sqrt(x^2+6x)-x', 'inf')],
        [T('логарифм на степень', 'a logarithm over a power', 'logarifmning darajaga nisbati'), '$0$', lm('ln(x)/sqrt(x)', 'inf')],
      ] },
      miss: [
        [R`$\infty - \infty = 0$`, T('обе части бесконечны, но их разность может быть любой', 'both parts are infinite, but their difference may be anything', 'ikkala qism cheksiz, lekin ayirmasi har qanday bo‘lishi mumkin'), T('умножить на сопряжённое', 'multiply by the conjugate', 'qo‘shma ifodaga ko‘paytirish')],
        [R`$\dfrac{\infty}{\infty} = 1$`, T('важны коэффициенты и степени', 'the coefficients and the powers matter', 'koeffitsiyent va darajalar muhim'), T('сравнить старшие члены', 'compare the leading terms', 'bosh hadlarni solishtirish')],
        [R`$\sqrt{x^2 + 1} \sim x$`, T('при $x \\to -\\infty$ это неверно: корень не бывает отрицательным', 'false for $x \\to -\\infty$: a root is never negative', '$x \\to -\\infty$ da noto‘g‘ri: ildiz manfiy bo‘lmaydi'), R`$\sqrt{x^2 + 1} \sim |x|$`],
        [T('заменить старшими членами в точке $x \\to 0$', 'using the leading terms for $x \\to 0$', '$x \\to 0$ da bosh hadlarga almashtirish'), T('около нуля главные, наоборот, младшие', 'near zero, on the contrary, the lower ones are the main ones', 'nol yaqinida, aksincha, kichiklari asosiy'), T('правило только для бесконечности', 'the rule is only for infinity', 'qoida faqat cheksizlik uchun')],
      ],
    },
    trig: {
      d: T('Около нуля синус угла почти равен самому углу, а $1 - \\cos u$ — половине квадрата. Заменив сложную функцию её главным членом, вы решаете предел в одну строку. Здесь вы отработаете сами замены и поймёте, где они запрещены.', 'Near zero the sine of an angle almost equals the angle itself, and $1 - \\cos u$ equals half of the square. By replacing a complicated function with its leading term you solve a limit in one line. Here you practise the replacements themselves and learn where they are forbidden.', 'Nol yaqinida burchak sinusi burchakning o‘ziga, $1 - \\cos u$ esa kvadratning yarmiga deyarli teng. Murakkab funksiyani bosh hadiga almashtirib, limitni bir satrda yechasiz. Bu yerda almashtirishlarning o‘zini va qayerda taqiqlanganini o‘rganasiz.'),
      idea: { h: T('Главный член вместо функции', 'The leading term instead of the function', 'Funksiya o‘rniga bosh had'), p: [
        T('Запись $f \\sim g$ означает, что $\\frac{f}{g} \\to 1$. В произведении и частном $f$ можно заменить на $g$: предел умножится на единицу, то есть не изменится.', 'The notation $f \\sim g$ means that $\\frac{f}{g} \\to 1$. In a product or a quotient $f$ may be replaced with $g$: the limit is multiplied by one, that is, it does not change.', '$f \\sim g$ yozuvi $\\frac{f}{g} \\to 1$ ni anglatadi. Ko‘paytma va bo‘linmada $f$ ni $g$ ga almashtirish mumkin: limit birga ko‘payadi, ya’ni o‘zgarmaydi.'),
        T('В сумме так нельзя. У $\\tan x$ и $\\sin x$ главный член один — $x$, но разность $\\tan x - \\sin x$ не ноль: она ведёт себя как $\\frac{x^3}{2}$. Когда главные части уничтожились, ответ дают следующие.', 'In a sum this is not allowed. $\\tan x$ and $\\sin x$ have the same leading term $x$, but the difference $\\tan x - \\sin x$ is not zero: it behaves like $\\frac{x^3}{2}$. When the leading parts cancel, the next ones give the answer.', 'Yig‘indida bunday qilib bo‘lmaydi. $\\tan x$ va $\\sin x$ ning bosh hadi bir xil — $x$, lekin $\\tan x - \\sin x$ ayirma nol emas: u $\\frac{x^3}{2}$ kabi bo‘ladi. Bosh qismlar yo‘qolganda javobni keyingilari beradi.'),
      ], f: R`\lim_{u \to 0} \frac{\sin u}{u} = 1, \qquad \lim_{u \to 0} \frac{1 - \cos u}{u^2} = \frac12` },
      plan: [
        T('Проверьте, что аргумент каждой функции идёт к нулю.', 'Make sure that the argument of every function goes to zero.', 'Har bir funksiya argumenti nolga borishini tekshiring.'),
        T('Разбейте выражение на множители. Суммы не трогайте.', 'Split the expression into factors. Leave sums alone.', 'Ifodani ko‘paytuvchilarga ajrating. Yig‘indilarga tegmang.'),
        T('Замените каждый множитель главным членом с его коэффициентом.', 'Replace every factor with its leading term and its coefficient.', 'Har bir ko‘paytuvchini koeffitsiyenti bilan bosh hadiga almashtiring.'),
        T('Сложите степени $x$ сверху и снизу, сократите, запишите ответ.', 'Add up the powers of $x$ on the top and on the bottom, cancel, write the answer.', 'Surat va maxrajdagi $x$ darajalarini qo‘shing, qisqartiring, javobni yozing.'),
      ],
      sheet: { head: [T('Функция', 'Function', 'Funksiya'), T('Главный член', 'Leading term', 'Bosh had'), T('Точнее', 'More precisely', 'Aniqroq'), T('Пример', 'Example', 'Misol')], rows: [
        [R`$\sin u$`, '$u$', R`$u - \dfrac{u^3}{6}$`, lm('sin(5x)/sin(2x)', '0')],
        [R`$\tan u$`, '$u$', R`$u + \dfrac{u^3}{3}$`, lm('tan(3x)/x', '0')],
        [R`$1 - \cos u$`, R`$\dfrac{u^2}{2}$`, R`$\dfrac{u^2}{2} - \dfrac{u^4}{24}$`, lm('(1-cos(3x))/x^2', '0')],
        [R`$e^u - 1$`, '$u$', R`$u + \dfrac{u^2}{2}$`, lm('(exp(4x)-1)/x', '0')],
        [R`$\ln(1 + u)$`, '$u$', R`$u - \dfrac{u^2}{2}$`, lm('ln(1+2x)/(3x)', '0')],
        [R`$\sqrt{1 + u} - 1$`, R`$\dfrac{u}{2}$`, R`$\dfrac{u}{2} - \dfrac{u^2}{8}$`, lm('(sqrt(1+6x)-1)/x', '0')],
      ] },
      miss: [
        [R`$\sin 5x \sim x$`, T('потерян коэффициент аргумента', 'the coefficient of the argument is lost', 'argument koeffitsiyenti yo‘qolgan'), R`$\sin 5x \sim 5x$`],
        [R`$1 - \cos 3x \sim \dfrac{3x^2}{2}$`, T('в квадрат возводится весь аргумент', 'the whole argument is squared', 'butun argument kvadratga oshiriladi'), R`$\dfrac{9x^2}{2}$`],
        [R`$\tan x - \sin x \sim x - x = 0$`, T('слагаемые заменять нельзя', 'terms may not be replaced', 'qo‘shiluvchilarni almashtirib bo‘lmaydi'), R`$\tan x\,(1 - \cos x) \sim \dfrac{x^3}{2}$`],
        [R`$\sin x \sim x,\ x \to \pi$`, T('аргумент должен идти к нулю', 'the argument must go to zero', 'argument nolga borishi kerak'), R`$\sin x = \sin(\pi - x) \sim \pi - x$`],
      ],
    },
    expo: {
      d: T('Единица в бесконечной степени — не единица. Если основание чуть больше единицы, а показатель огромен, крошечные прибавки накапливаются, и появляется число $e$. Здесь вы научитесь узнавать этот вид и сразу писать показатель.', 'One to an infinite power is not one. If the base is slightly greater than one and the exponent is huge, tiny additions pile up, and the number $e$ appears. Here you learn to recognise this form and to write the exponent at once.', 'Birning cheksiz darajasi bir emas. Asos birdan sal katta, daraja esa ulkan bo‘lsa, mayda qo‘shimchalar yig‘iladi va $e$ soni paydo bo‘ladi. Bu yerda shu ko‘rinishni tanishni va darajani darrov yozishni o‘rganasiz.'),
      idea: { h: T('Маленькая прибавка, огромная степень', 'A small addition, a huge power', 'Kichik qo‘shimcha, ulkan daraja'), p: [
        T('Прибавка $\\frac1n$ сама по себе ничего не значит, но её применяют $n$ раз. Произведение $\\frac1n \\cdot n = 1$ не исчезает и не растёт: оно и становится показателем у числа $e = 2.71828\\dots$', 'The addition $\\frac1n$ means nothing by itself, but it is applied $n$ times. The product $\\frac1n \\cdot n = 1$ neither vanishes nor grows: it becomes the exponent of the number $e = 2.71828\\dots$', '$\\frac1n$ qo‘shimchaning o‘zi hech narsa emas, lekin u $n$ marta qo‘llanadi. $\\frac1n \\cdot n = 1$ ko‘paytma yo‘qolmaydi ham, o‘smaydi ham: u $e = 2.71828\\dots$ sonining darajasiga aylanadi.'),
        T('Отсюда общее правило. Пусть $u \\to 1$ и $v \\to \\infty$. Посчитайте, насколько основание отличается от единицы, и умножьте на показатель. Предел этого произведения встаёт в показатель $e$.', 'Hence the general rule. Let $u \\to 1$ and $v \\to \\infty$. Compute how much the base differs from one and multiply by the exponent. The limit of this product becomes the exponent of $e$.', 'Bundan umumiy qoida. $u \\to 1$ va $v \\to \\infty$ bo‘lsin. Asos birdan qancha farq qilishini hisoblang va darajaga ko‘paytiring. Shu ko‘paytmaning limiti $e$ ning darajasiga yoziladi.'),
      ], f: R`\lim u^{v} = e^{c}, \qquad c = \lim\,(u - 1)\,v` },
      plan: [
        T('Найдите предел основания. Если это не единица, число $e$ не нужно.', 'Find the limit of the base. If it is not one, the number $e$ is not needed.', 'Asos limitini toping. U bir bo‘lmasa, $e$ soni kerak emas.'),
        T('Убедитесь, что показатель растёт без границы.', 'Make sure that the exponent grows without a bound.', 'Daraja chegarasiz o‘sishiga ishonch hosil qiling.'),
        T('Запишите основание как $1 + \\dots$ и умножьте добавку на показатель.', 'Write the base as $1 + \\dots$ and multiply the addition by the exponent.', 'Asosni $1 + \\dots$ ko‘rinishida yozing va qo‘shimchani darajaga ko‘paytiring.'),
        T('Возьмите предел произведения и поставьте его в показатель $e$.', 'Take the limit of the product and make it the exponent of $e$.', 'Ko‘paytma limitini oling va $e$ ning darajasiga yozing.'),
      ],
      sheet: { head: [T('Вид', 'Form', 'Ko‘rinish'), T('Показатель $c$', 'Exponent $c$', 'Daraja $c$'), T('Пример', 'Example', 'Misol')], rows: [
        [R`$\left(1 + \dfrac{k}{x}\right)^{mx},\ x \to \infty$`, '$km$', lm('(1+2/x)^(3x)', 'inf')],
        [R`$(1 + kx)^{m/x},\ x \to 0$`, '$km$', lm('(1-3x)^(1/x)', '0')],
        [R`$\left(\dfrac{x + a}{x + b}\right)^{mx},\ x \to \infty$`, '$(a - b)\\,m$', lm('((x+2)/(x-1))^x', 'inf')],
        [R`$(\cos kx)^{m/x^2},\ x \to 0$`, R`$-\dfrac{k^2 m}{2}$`, lm('cos(x)^(1/x^2)', '0')],
      ] },
      miss: [
        [R`$1^{\infty} = 1$`, T('основание не равно единице, а только идёт к ней', 'the base does not equal one, it only tends to it', 'asos birga teng emas, faqat unga intiladi'), T('посчитать $(u - 1)\\,v$', 'compute $(u - 1)\\,v$', '$(u - 1)\\,v$ ni hisoblash')],
        [R`$\left(\dfrac{2x + 1}{x}\right)^{x} \to e$`, T('основание идёт к $2$, а не к единице', 'the base tends to $2$ and not to one', 'asos birga emas, $2$ ga boradi'), lm('((2x+1)/x)^x', 'inf')],
        [R`$\left(1 - \dfrac1x\right)^{x} \to e$`, T('потерян знак добавки', 'the sign of the addition is lost', 'qo‘shimcha ishorasi yo‘qolgan'), lm('(1-1/x)^x', 'inf')],
        [T('записать в ответ только показатель $c$', 'writing only the exponent $c$ as the answer', 'javobga faqat $c$ darajani yozish'), T('$c$ — это логарифм ответа', '$c$ is the logarithm of the answer', '$c$ — javobning logarifmi'), '$e^{c}$'],
      ],
    },
    lhop: {
      d: T('Если сверху и снизу нули, отношение функций у точки решают их скорости, то есть производные. Правило Лопиталя мощное, но с условием. Здесь вы отработаете проверку условия, производные частей, один и два шага и перевод произведения в дробь.', 'If both the top and the bottom are zero, the ratio of the functions near the point is decided by their rates, that is, by the derivatives. L’Hôpital’s rule is powerful, but it has a condition. Here you practise checking the condition, the derivatives of the parts, one and two steps and turning a product into a fraction.', 'Surat ham, maxraj ham nol bo‘lsa, nuqta yaqinidagi nisbatni ularning tezligi, ya’ni hosilalari hal qiladi. Lopital qoidasi kuchli, lekin sharti bor. Bu yerda shartni tekshirish, qismlar hosilasi, bir va ikki qadam hamda ko‘paytmani kasrga aylantirishni mashq qilasiz.'),
      idea: { h: T('Отношение скоростей', 'The ratio of the rates', 'Tezliklar nisbati'), p: [
        T('Пусть $f(a) = g(a) = 0$. Рядом с точкой каждая функция почти совпадает с касательной: $f \\approx f\'(a)(x - a)$ и $g \\approx g\'(a)(x - a)$. В дроби множитель $x - a$ сокращается, и остаётся отношение наклонов.', 'Let $f(a) = g(a) = 0$. Near the point every function almost coincides with its tangent: $f \\approx f\'(a)(x - a)$ and $g \\approx g\'(a)(x - a)$. The factor $x - a$ cancels in the fraction, and the ratio of the slopes remains.', '$f(a) = g(a) = 0$ bo‘lsin. Nuqta yaqinida har bir funksiya urinmasi bilan deyarli ustma-ust: $f \\approx f\'(a)(x - a)$ va $g \\approx g\'(a)(x - a)$. Kasrda $x - a$ ko‘paytuvchi qisqaradi va qiyaliklar nisbati qoladi.'),
        T('Отсюда видно и условие. Если $f(a) \\ne 0$, касательная начинается не с нуля, сокращать нечего, и производные ничего не говорят об ответе. Есть и второе условие: предел отношения производных должен существовать.', 'This also explains the condition. If $f(a) \\ne 0$, the tangent does not start from zero, there is nothing to cancel, and the derivatives say nothing about the answer. There is a second condition too: the limit of the ratio of the derivatives must exist.', 'Shart ham shundan ko‘rinadi. $f(a) \\ne 0$ bo‘lsa, urinma noldan boshlanmaydi, qisqartiradigan narsa yo‘q va hosilalar javob haqida hech narsa aytmaydi. Ikkinchi shart ham bor: hosilalar nisbatining limiti mavjud bo‘lishi kerak.'),
      ], f: R`\lim_{x \to a} \frac{f(x)}{g(x)} = \lim_{x \to a} \frac{f'(x)}{g'(x)}` },
      plan: [
        T('Подставьте точку. Продолжайте, только если вышло $\\frac00$ или $\\frac{\\infty}{\\infty}$.', 'Substitute the point. Go on only if you get $\\frac00$ or $\\frac{\\infty}{\\infty}$.', 'Nuqtani qo‘ying. Faqat $\\frac00$ yoki $\\frac{\\infty}{\\infty}$ chiqsa, davom eting.'),
        T('Найдите производную верха и производную низа — по отдельности.', 'Find the derivative of the top and the derivative of the bottom separately.', 'Surat hosilasini va maxraj hosilasini alohida toping.'),
        T('Упростите новую дробь: иногда она сокращается.', 'Simplify the new fraction: sometimes it cancels.', 'Yangi kasrni soddalashtiring: ba’zan u qisqaradi.'),
        T('Подставьте точку снова. Число — ответ, снова $\\frac00$ — ещё один шаг.', 'Substitute the point again. A number is the answer, $\\frac00$ again means one more step.', 'Nuqtani yana qo‘ying. Son — javob, yana $\\frac00$ — yana bir qadam.'),
      ],
      sheet: { head: [T('Вид', 'Form', 'Ko‘rinish'), T('Что делать', 'What to do', 'Nima qilish kerak'), T('Пример', 'Example', 'Misol')], rows: [
        [R`$\dfrac00$`, T('сразу правило', 'the rule at once', 'darhol qoida'), lm('(exp(x)-1)/sin(2x)', '0')],
        [R`$\dfrac{\infty}{\infty}$`, T('сразу правило', 'the rule at once', 'darhol qoida'), lm('ln(x)/x', 'inf')],
        [R`$0 \cdot \infty$`, T('один множитель — в знаменатель', 'move one factor to the denominator', 'bitta ko‘paytuvchi — maxrajga'), lm('x*ln(x)', '0+')],
        [R`$\infty - \infty$`, T('общий знаменатель', 'a common denominator', 'umumiy maxraj'), lm('1/x-1/sin(x)', '0')],
        [T('число', 'a number', 'son'), T('правило не нужно и запрещено', 'the rule is not needed and is forbidden', 'qoida kerak emas va taqiqlanadi'), lm('cos(x)/(x+1)', '0')],
      ] },
      miss: [
        [R`$\left(\dfrac{f}{g}\right)' = \dfrac{f'g - fg'}{g^2}$`, T('это производная дроби, а нужна дробь производных', 'this is the derivative of a fraction, and we need the fraction of derivatives', 'bu kasr hosilasi, bizga esa hosilalar kasri kerak'), R`$\dfrac{f'}{g'}$`],
        [R`$\dfrac{\cos x}{x + 1} \to \dfrac{-\sin x}{1} \to 0$`, T('вида $\\frac00$ нет, правило неприменимо', 'there is no $\\frac00$ form, the rule does not apply', '$\\frac00$ ko‘rinishi yo‘q, qoida qo‘llanmaydi'), T('подставить: ответ $1$', 'substitute: the answer is $1$', 'qo‘yish: javob $1$')],
        [T('предела у $\\dfrac{f\'}{g\'}$ нет, значит, нет и ответа', '$\\dfrac{f\'}{g\'}$ has no limit, so there is no answer', '$\\dfrac{f\'}{g\'}$ ning limiti yo‘q, demak javob ham yo‘q'), T('правило в этом случае молчит: $\\dfrac{x + \\sin x}{x} \\to 1$ при $x \\to +\\infty$, хотя $1 + \\cos x$ колеблется', 'the rule is silent in this case: $\\dfrac{x + \\sin x}{x} \\to 1$ for $x \\to +\\infty$, although $1 + \\cos x$ oscillates', 'bu holda qoida hech narsa demaydi: $x \\to +\\infty$ da $\\dfrac{x + \\sin x}{x} \\to 1$, garchi $1 + \\cos x$ tebransa ham'), T('искать предел другим приёмом', 'find the limit with another technique', 'limitni boshqa usul bilan topish')],
        [T('дифференцировать лишний раз', 'differentiating once too often', 'ortiqcha marta hosila olish'), T('после числа условие уже нарушено', 'once there is a number, the condition no longer holds', 'son chiqqandan keyin shart buzilgan'), T('проверять вид перед каждым шагом', 'check the form before every step', 'har qadamdan oldin ko‘rinishni tekshirish')],
        [R`$(\sin 2x)' = \cos 2x$`, T('забыта внутренняя производная', 'the inner derivative is forgotten', 'ichki hosila unutilgan'), R`$2\cos 2x$`],
      ],
    },
    eps: {
      d: T('Слова «сколь угодно близко» превращаются в точное утверждение: на любую точность $\\varepsilon$ найдётся окно $\\delta$. Здесь вы шаг за шагом научитесь это окно находить: для прямой, для кривой и приёмом $\\delta \\le 1$ для параболы.', 'The words “arbitrarily close” become a precise statement: for any accuracy $\\varepsilon$ there is a window $\\delta$. Here you learn step by step to find this window: for a line, for a curve and, by the promise $\\delta \\le 1$, for a parabola.', '«Istalgancha yaqin» degan so‘zlar aniq jumlaga aylanadi: har qanday $\\varepsilon$ aniqlik uchun $\\delta$ oyna topiladi. Bu yerda shu oynani qadamma-qadam topishni o‘rganasiz: to‘g‘ri chiziq uchun, egri chiziq uchun va $\\delta \\le 1$ usuli bilan parabola uchun.'),
      idea: { h: T('Игра: точность против окна', 'A game: accuracy against a window', 'O‘yin: aniqlik oynaga qarshi'), p: [
        T('Представьте игру. Соперник называет точность $\\varepsilon$: полосу от $L - \\varepsilon$ до $L + \\varepsilon$. Вы отвечаете окном $\\delta$ вокруг $a$. Вы выиграли, если весь график над окном, кроме, может быть, самой точки, лежит в полосе.', 'Imagine a game. The opponent names an accuracy $\\varepsilon$: a band from $L - \\varepsilon$ to $L + \\varepsilon$. You answer with a window $\\delta$ around $a$. You win if the whole graph above the window, except perhaps the point itself, lies in the band.', 'O‘yinni tasavvur qiling. Raqib $\\varepsilon$ aniqlikni aytadi: $L - \\varepsilon$ dan $L + \\varepsilon$ gacha yo‘lak. Siz $a$ atrofidagi $\\delta$ oyna bilan javob berasiz. Oyna ustidagi butun grafik (nuqtaning o‘zi bundan mustasno bo‘lishi mumkin) yo‘lakda yotsa, yutdingiz.'),
        T('Число $L$ — предел, если вы можете ответить на любую точность, даже самую мелкую. Порядок важен: сначала $\\varepsilon$, потом $\\delta$. Подходит любое окно, которое уже найденного.', 'The number $L$ is the limit if you can answer any accuracy, however fine. The order matters: first $\\varepsilon$, then $\\delta$. Any window narrower than the one found fits too.', '$L$ soni — limit, agar har qanday, eng mayda aniqlikka ham javob bera olsangiz. Tartib muhim: avval $\\varepsilon$, keyin $\\delta$. Topilganidan torroq har qanday oyna ham yaraydi.'),
      ], f: R`\forall\, \varepsilon > 0 \ \ \exists\, \delta > 0: \quad 0 < |x - a| < \delta \ \Rightarrow\ |f(x) - L| < \varepsilon` },
      plan: [
        T('Запишите $|f(x) - L|$ и упростите.', 'Write $|f(x) - L|$ and simplify.', '$|f(x) - L|$ ni yozing va soddalashtiring.'),
        T('Вынесите множитель $|x - a|$: получится $M \\cdot |x - a|$.', 'Take out the factor $|x - a|$: you get $M \\cdot |x - a|$.', '$|x - a|$ ko‘paytuvchini chiqaring: $M \\cdot |x - a|$ hosil bo‘ladi.'),
        T('Если $M$ зависит от $x$, пообещайте $\\delta \\le 1$ и ограничьте $M$ числом.', 'If $M$ depends on $x$, promise that $\\delta \\le 1$ and bound $M$ by a number.', '$M$ $x$ ga bog‘liq bo‘lsa, $\\delta \\le 1$ deb va’da bering va $M$ ni son bilan chegaralang.'),
        T('Возьмите $\\delta = \\frac{\\varepsilon}{M}$ (или меньшее из него и $1$).', 'Take $\\delta = \\frac{\\varepsilon}{M}$ (or the smaller of it and $1$).', '$\\delta = \\frac{\\varepsilon}{M}$ ni oling (yoki u va $1$ ning kichigini).'),
        T('Проверьте край окна подстановкой.', 'Check the edge of the window by substitution.', 'Oyna chetini qo‘yib tekshiring.'),
      ],
      sheet: { head: [T('Функция', 'Function', 'Funksiya'), T('Расстояние до предела', 'The distance to the limit', 'Limitgacha masofa'), R`$\delta$`], rows: [
        [R`$kx + b$`, R`$|k|\,|x - a|$`, R`$\dfrac{\varepsilon}{|k|}$`],
        [R`$x^2,\ a > 0$`, R`$|x + a|\,|x - a| < (2a + 1)\,|x - a|$`, R`$\min\left(1,\ \dfrac{\varepsilon}{2a + 1}\right)$`],
        [R`$x^2,\ a = 0$`, R`$|x|^2$`, R`$\sqrt{\varepsilon}$`],
        [R`$\sqrt{x},\ a > 0$`, R`$\dfrac{|x - a|}{\sqrt{x} + \sqrt{a}} \le \dfrac{|x - a|}{\sqrt{a}}$`, R`$\min\left(a,\ \varepsilon\sqrt{a}\right)$`],
      ] },
      miss: [
        [R`$\delta = \varepsilon \cdot |k|$`, T('окно должно быть уже полосы, если прямая крутая', 'for a steep line the window must be narrower than the band', 'chiziq tik bo‘lsa, oyna yo‘lakdan tor bo‘lishi kerak'), R`$\delta = \dfrac{\varepsilon}{|k|}$`],
        [T('$\\delta$ зависит от $x$', '$\\delta$ depends on $x$', '$\\delta$ $x$ ga bog‘liq'), T('окно выбирают до того, как выбран $x$', 'the window is chosen before $x$ is', 'oyna $x$ dan oldin tanlanadi'), T('$\\delta$ зависит только от $\\varepsilon$ и $a$', '$\\delta$ depends only on $\\varepsilon$ and $a$', '$\\delta$ faqat $\\varepsilon$ va $a$ ga bog‘liq')],
        [T('взять большее из двух расстояний', 'taking the larger of the two distances', 'ikki masofaning kattasini olish'), T('с одной стороны график выйдет из полосы', 'the graph leaves the band on one side', 'bir tomonda grafik yo‘lakdan chiqadi'), T('взять меньшее', 'take the smaller one', 'kichigini olish')],
      ],
    },
    seq: {
      d: T('У последовательности есть номер шага, и он всегда растёт. Вопрос один: к чему идут члены и с какого номера ошибка уже мала. Именно так говорят, что обучение сошлось. Здесь — вычисление членов, пределы, степени $q^n$, номер $N$ и подпоследовательности.', 'A sequence has a step number, and it always grows. There is one question: where the terms go and from which number on the error is already small. This is exactly how we say that training has converged. Here you compute terms, limits, powers $q^n$, the number $N$ and subsequences.', 'Ketma-ketlikda qadam raqami bor va u doim o‘sadi. Savol bitta: hadlar qayerga boradi va qaysi raqamdan boshlab xato kichik. O‘qitish yaqinlashdi deganda aynan shu nazarda tutiladi. Bu yerda — hadlarni hisoblash, limitlar, $q^n$ darajalar, $N$ raqami va qism ketma-ketliklar.'),
      idea: { h: T('Полоса, из которой больше не выходят', 'A band that is never left again', 'Boshqa chiqib ketilmaydigan yo‘lak'), p: [
        T('Число $L$ — предел, если в полосу $L \\pm \\varepsilon$ любой ширины попадают все члены, начиная с некоторого номера. Снаружи останется лишь конечное число первых членов.', 'The number $L$ is the limit if a band $L \\pm \\varepsilon$ of any width contains all the terms from some number on. Only finitely many first terms stay outside.', '$L$ soni — limit, agar istalgan kenglikdagi $L \\pm \\varepsilon$ yo‘lakka qandaydir raqamdan boshlab barcha hadlar tushsa. Tashqarida faqat chekli sondagi dastlabki hadlar qoladi.'),
        T('Градиентный спуск на параболе даёт $w_n = w^* + c\\,q^n$. Если $|q| < 1$, шаги сходятся, и каждый раз ошибка умножается на $|q|$. Если $|q| \\ge 1$, обучение не сойдётся, сколько ни жди.', 'Gradient descent on a parabola gives $w_n = w^* + c\\,q^n$. If $|q| < 1$, the steps converge, and the error is multiplied by $|q|$ each time. If $|q| \\ge 1$, training does not converge, however long you wait.', 'Parabolada gradiyent tushish $w_n = w^* + c\\,q^n$ ni beradi. $|q| < 1$ bo‘lsa, qadamlar yaqinlashadi va xato har safar $|q|$ ga ko‘payadi. $|q| \\ge 1$ bo‘lsa, qancha kutmang, o‘qitish yaqinlashmaydi.'),
      ], f: R`\forall\, \varepsilon > 0 \ \ \exists\, N: \quad n \ge N \ \Rightarrow\ |a_n - L| < \varepsilon` },
      plan: [
        T('Выпишите несколько первых членов: они покажут характер.', 'Write out several first terms: they show the character.', 'Bir nechta dastlabki hadni yozing: ular xarakterni ko‘rsatadi.'),
        T('Разберитесь, что гаснет: $\\frac1n$, $q^n$ при $|q| < 1$.', 'See what dies out: $\\frac1n$, $q^n$ for $|q| < 1$.', 'Nima so‘nishini aniqlang: $\\frac1n$, $|q| < 1$ da $q^n$.'),
        T('Есть $(-1)^n$ — проверьте чётные и нечётные номера отдельно.', 'If there is $(-1)^n$, check the even and the odd numbers separately.', '$(-1)^n$ bo‘lsa, juft va toq raqamlarni alohida tekshiring.'),
        T('Для номера $N$ решите $|a_n - L| < \\varepsilon$ и возьмите первое целое, которое подходит.', 'For the number $N$ solve $|a_n - L| < \\varepsilon$ and take the first suitable whole number.', '$N$ raqami uchun $|a_n - L| < \\varepsilon$ ni yeching va birinchi yaroqli butun sonni oling.'),
      ],
      sheet: { head: [T('Последовательность', 'Sequence', 'Ketma-ketlik'), T('Предел', 'Limit', 'Limit'), T('Почему', 'Why', 'Nega')], rows: [
        [R`$\dfrac{1}{n^p},\ p > 0$`, '$0$', T('знаменатель растёт', 'the denominator grows', 'maxraj o‘sadi')],
        [R`$q^n,\ |q| < 1$`, '$0$', T('ошибка каждый раз умножается на $|q|$', 'every time the error is multiplied by $|q|$', 'xato har safar $|q|$ ga ko‘payadi')],
        [R`$q^n,\ q > 1$`, R`$+\infty$`, T('рост без границы', 'growth without a bound', 'chegarasiz o‘sish')],
        [R`$(-1)^n$`, T('нет', 'none', 'yo‘q'), T('чётные дают $1$, нечётные $-1$', 'the even ones give $1$, the odd ones $-1$', 'juftlari $1$, toqlari $-1$ beradi')],
        [R`$\sqrt[n]{n}$`, '$1$', R`$n^{1/n} = e^{\ln n / n}$`],
        [R`$\left(1 + \dfrac1n\right)^{n}$`, '$e$', T('определение числа $e$', 'the definition of the number $e$', '$e$ sonining ta’rifi')],
      ] },
      miss: [
        [T('«члены не равны $L$, значит, предела нет»', '“the terms never equal $L$, so there is no limit”', '«hadlar $L$ ga teng emas, demak limit yo‘q»'), T('нужно приближение, а не равенство', 'closeness is needed, not equality', 'tenglik emas, yaqinlashish kerak'), R`$\dfrac1n \to 0$`],
        [T('$N = \\frac{1}{\\varepsilon}$ без проверки', '$N = \\frac{1}{\\varepsilon}$ without a check', 'tekshirmasdan $N = \\frac{1}{\\varepsilon}$'), T('неравенство строгое: на границе ошибка ещё равна $\\varepsilon$', 'the inequality is strict: at the boundary the error still equals $\\varepsilon$', 'tengsizlik qat’iy: chegarada xato hali $\\varepsilon$ ga teng'), T('взять следующий номер', 'take the next number', 'keyingi raqamni olish')],
        [T('взять среднее двух подпоследовательностей', 'taking the average of two subsequences', 'ikki qism ketma-ketlik o‘rtachasini olish'), T('возле среднего членов нет', 'there are no terms near the average', 'o‘rtacha yaqinida hadlar yo‘q'), T('предела нет', 'there is no limit', 'limit yo‘q')],
      ],
    },
    dq: {
      d: T('Производная — это предел, и с неё начинается всё обучение нейросетей. Возьмите две точки графика, посчитайте наклон секущей и сдвигайте точки друг к другу. Здесь вы отработаете приращение, разностное отношение, предел и случай, когда наклона нет.', 'A derivative is a limit, and all training of neural networks begins with it. Take two points of a graph, compute the slope of the secant and move the points together. Here you practise the increment, the difference quotient, the limit and the case where there is no slope.', 'Hosila — bu limit, neyron tarmoqlarni o‘qitish esa undan boshlanadi. Grafikning ikki nuqtasini oling, kesuvchi qiyaligini hisoblang va nuqtalarni bir-biriga yaqinlashtiring. Bu yerda orttirma, ayirmali nisbat, limit va qiyalik yo‘q bo‘lgan holatni mashq qilasiz.'),
      idea: { h: T('Наклон в одной точке', 'The slope at a single point', 'Bitta nuqtadagi qiyalik'), p: [
        T('Чтобы найти наклон, нужны две точки. Но касательная проходит через одну. Поэтому берут вторую точку на расстоянии $h$, считают наклон секущей и смотрят, куда он идёт при $h \\to 0$.', 'To find a slope we need two points. But a tangent goes through one. So we take a second point at a distance $h$, compute the slope of the secant and see where it goes as $h \\to 0$.', 'Qiyalikni topish uchun ikki nuqta kerak. Lekin urinma bitta nuqtadan o‘tadi. Shuning uchun $h$ masofada ikkinchi nuqta olinadi, kesuvchi qiyaligi hisoblanadi va $h \\to 0$ da u qayerga borishi kuzatiladi.'),
        T('Подставить $h = 0$ сразу нельзя: выйдет $\\frac00$. Сначала нужно упростить дробь так, чтобы $h$ в знаменателе сократился. У хорошей функции он сокращается всегда, потому что приращение начинается со слагаемого, где есть $h$.', 'We cannot put $h = 0$ at once: that gives $\\frac00$. First the fraction has to be simplified so that $h$ in the denominator cancels. For a good function it always does, because the increment starts with a term that contains $h$.', 'Darrov $h = 0$ ni qo‘yib bo‘lmaydi: $\\frac00$ chiqadi. Avval kasrni maxrajdagi $h$ qisqaradigan qilib soddalashtirish kerak. Yaxshi funksiyada u doim qisqaradi, chunki orttirma $h$ li haddan boshlanadi.'),
      ], f: R`f'(a) = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}` },
      plan: [
        T('Посчитайте $f(a + h)$: вместо $x$ — вся скобка $(a + h)$.', 'Compute $f(a + h)$: the whole bracket $(a + h)$ stands for $x$.', '$f(a + h)$ ni hisoblang: $x$ o‘rniga butun $(a + h)$ qavs.'),
        T('Вычтите $f(a)$. Слагаемые без $h$ должны исчезнуть.', 'Subtract $f(a)$. The terms without $h$ must vanish.', '$f(a)$ ni ayiring. $h$ siz hadlar yo‘qolishi kerak.'),
        T('Поделите на $h$ и сократите.', 'Divide by $h$ and cancel.', '$h$ ga bo‘ling va qisqartiring.'),
        T('Теперь поставьте $h = 0$. Это и есть наклон касательной.', 'Now put $h = 0$. This is the slope of the tangent.', 'Endi $h = 0$ ni qo‘ying. Bu — urinmaning qiyaligi.'),
      ],
      sheet: { head: ['$f(x)$', T('Отношение после сокращения', 'The quotient after cancelling', 'Qisqartirgandan keyingi nisbat'), "$f'(a)$"], rows: [
        ['$kx + b$', '$k$', '$k$'],
        ['$x^2$', '$2a + h$', '$2a$'],
        ['$x^3$', '$3a^2 + 3ah + h^2$', '$3a^2$'],
        [R`$\dfrac1x$`, R`$-\dfrac{1}{a(a + h)}$`, R`$-\dfrac{1}{a^2}$`],
        [R`$\sqrt{x}$`, R`$\dfrac{1}{\sqrt{a + h} + \sqrt{a}}$`, R`$\dfrac{1}{2\sqrt{a}}$`],
        [R`$|x|,\ a = 0$`, R`$\dfrac{|h|}{h} = \pm 1$`, T('нет', 'none', 'yo‘q')],
      ] },
      miss: [
        ['$(a + h)^2 = a^2 + h^2$', T('потеряно удвоенное произведение', 'the doubled product is lost', 'ikkilangan ko‘paytma yo‘qolgan'), '$a^2 + 2ah + h^2$'],
        [R`$f(a + h) = f(a) + h$`, T('сдвигается аргумент, а не значение', 'the argument is shifted, not the value', 'qiymat emas, argument suriladi'), T('подставить $a + h$ в формулу', 'substitute $a + h$ into the formula', '$a + h$ ni formulaga qo‘yish')],
        [T('поставить $h = 0$ до сокращения', 'putting $h = 0$ before cancelling', 'qisqartirishdan oldin $h = 0$ qo‘yish'), T('получится $\\frac00$', 'this gives $\\frac00$', '$\\frac00$ chiqadi'), T('сначала сократить $h$', 'cancel $h$ first', 'avval $h$ ni qisqartirish')],
        [T('назвать $f(a)$ наклоном', 'calling $f(a)$ the slope', '$f(a)$ ni qiyalik deyish'), T('это высота точки', 'this is the height of the point', 'bu nuqta balandligi'), T('наклон — предел отношения', 'the slope is the limit of the quotient', 'qiyalik — nisbat limiti')],
      ],
    },
    path: {
      d: T('На прямой к точке ведут две дороги, а на плоскости — бесконечно много. Предел есть, только если все они приводят к одному числу. Здесь вы научитесь подставлять путь, ловить разные ответы и доказывать предел через расстояние $r$.', 'On a line two roads lead to a point, on a plane infinitely many do. The limit exists only if all of them lead to one number. Here you learn to substitute a path, to catch different answers and to prove a limit through the distance $r$.', 'To‘g‘ri chiziqda nuqtaga ikki yo‘l olib boradi, tekislikda esa cheksiz ko‘p. Limit faqat ularning hammasi bitta songa olib borsa mavjud. Bu yerda yo‘lni qo‘yish, har xil javoblarni topish va limitni $r$ masofa orqali isbotlashni o‘rganasiz.'),
      idea: { h: T('Бесконечно много дорог', 'Infinitely many roads', 'Cheksiz ko‘p yo‘l'), p: [
        T('Возьмите $f = \\frac{xy}{x^2 + y^2}$. На оси $x$ она равна нулю. На прямой $y = x$ — одной второй, как бы близко к нулю мы ни подошли. Две дороги дали два ответа, значит, предела нет.', 'Take $f = \\frac{xy}{x^2 + y^2}$. On the $x$ axis it is zero. On the line $y = x$ it is one half, however close to zero we come. Two roads gave two answers, so there is no limit.', '$f = \\frac{xy}{x^2 + y^2}$ ni oling. $x$ o‘qida u nolga teng. $y = x$ chiziqda esa nolga qancha yaqin kelmaylik, yarimga teng. Ikki yo‘l ikki javob berdi, demak limit yo‘q.'),
        T('Обратное не работает: сколько бы путей ни дали одно число, найдётся ещё не проверенный. Чтобы доказать предел, нужна оценка, которая верна сразу везде: $|f| \\le C\\,r$, где $r$ — расстояние до точки.', 'The converse does not work: however many paths give one number, there is an unchecked one. To prove a limit we need a bound that holds everywhere at once: $|f| \\le C\\,r$, where $r$ is the distance to the point.', 'Teskarisi ishlamaydi: qancha yo‘l bitta son bermasin, tekshirilmagani topiladi. Limitni isbotlash uchun birdan hamma joyda to‘g‘ri baho kerak: $|f| \\le C\\,r$, bu yerda $r$ — nuqtagacha masofa.'),
      ], f: R`x = r\cos\varphi, \quad y = r\sin\varphi, \quad x^2 + y^2 = r^2` },
      plan: [
        T('Проверьте оси: $y = 0$ и $x = 0$.', 'Check the axes: $y = 0$ and $x = 0$.', 'O‘qlarni tekshiring: $y = 0$ va $x = 0$.'),
        T('Проверьте прямые $y = kx$. Ответ зависит от $k$ — предела нет.', 'Check the lines $y = kx$. If the answer depends on $k$, there is no limit.', '$y = kx$ chiziqlarni tekshiring. Javob $k$ ga bog‘liq — limit yo‘q.'),
        T('Посмотрите на степени внизу: кривая, которая их уравнивает, — главный подозреваемый.', 'Look at the powers on the bottom: the curve that makes them equal is the main suspect.', 'Maxrajdagi darajalarga qarang: ularni tenglashtiradigan egri chiziq — asosiy gumonlanuvchi.'),
        T('Всё сошлось — докажите: перейдите к $r$ и $\\varphi$ и найдите оценку без угла.', 'If everything agrees, prove it: go over to $r$ and $\\varphi$ and find a bound without the angle.', 'Hammasi teng chiqsa — isbotlang: $r$ va $\\varphi$ ga o‘ting va burchaksiz baho toping.'),
      ],
      sheet: { head: [T('Что вышло', 'What we got', 'Nima chiqdi'), T('Вывод', 'The conclusion', 'Xulosa'), T('Пример', 'Example', 'Misol')], rows: [
        [T('два пути — два числа', 'two paths, two numbers', 'ikki yo‘l — ikki son'), T('предела нет', 'there is no limit', 'limit yo‘q'), R`$\dfrac{x^2 - y^2}{x^2 + y^2}$`],
        [T('ответ зависит от $k$', 'the answer depends on $k$', 'javob $k$ ga bog‘liq'), T('предела нет', 'there is no limit', 'limit yo‘q'), R`$\dfrac{xy}{x^2 + y^2} \to \dfrac{k}{1 + k^2}$`],
        [T('все прямые дают $0$, парабола — нет', 'all lines give $0$, a parabola does not', 'barcha chiziqlar $0$, parabola boshqa'), T('предела нет', 'there is no limit', 'limit yo‘q'), R`$\dfrac{x^2 y}{x^4 + y^2}$`],
        [R`$|f| \le C\,r$`, T('предел — $0$, доказано', 'the limit is $0$, proved', 'limit — $0$, isbotlandi'), R`$\left|\dfrac{x^2 y}{x^2 + y^2}\right| \le |y| \le r$`],
      ] },
      miss: [
        [T('«три пути дали $0$, значит, предел $0$»', '“three paths gave $0$, so the limit is $0$”', '«uchta yo‘l $0$ berdi, demak limit $0$»'), T('путей бесконечно много', 'there are infinitely many paths', 'yo‘llar cheksiz ko‘p'), T('нужна оценка через $r$', 'a bound in terms of $r$ is needed', '$r$ orqali baho kerak')],
        [T('взять путь, который не идёт в точку', 'taking a path that does not lead to the point', 'nuqtaga bormaydigan yo‘lni olish'), T('прямая $y = 1$ не проходит через начало координат', 'the line $y = 1$ does not pass through the origin', '$y = 1$ chiziq koordinatalar boshidan o‘tmaydi'), T('проверить: при $t \\to 0$ оба числа идут к нулю', 'check that both numbers go to zero as $t \\to 0$', 'tekshirish: $t \\to 0$ da ikkala son nolga boradi')],
        [T('посчитать сначала $x \\to 0$, потом $y \\to 0$', 'taking first $x \\to 0$ and then $y \\to 0$', 'avval $x \\to 0$, keyin $y \\to 0$ ni hisoblash'), T('это повторный предел: переменные идут по очереди, и другие пути не проверены', 'this is an iterated limit: the variables move in turn, and the other paths are not checked', 'bu takroriy limit: o‘zgaruvchilar navbat bilan boradi, boshqa yo‘llar tekshirilmagan'), T('обе переменные идут к нулю вместе', 'both variables go to zero together', 'ikkala o‘zgaruvchi birga nolga boradi')],
      ],
    },
    squeeze: {
      d: T('Функция колеблется так, что формулой её не возьмёшь, но она зажата между двумя простыми. Если они сходятся к одному числу, ей деваться некуда. Здесь вы научитесь находить границы колебания, писать оценку и видеть, когда зажим не сработает.', 'A function oscillates so wildly that no formula handles it, but it is squeezed between two simple ones. If they meet at one number, it has nowhere to go. Here you learn to find the bounds of the oscillation, to write an estimate and to see when the squeeze fails.', 'Funksiya shunday tebranadiki, formula bilan yechib bo‘lmaydi, lekin u ikki oddiy funksiya orasida qisilgan. Ular bitta songa kelsa, unga boshqa yo‘l yo‘q. Bu yerda tebranish chegaralarini topish, baho yozish va qisish qachon ishlamasligini ko‘rishni o‘rganasiz.'),
      idea: { h: T('Две границы, которые сходятся', 'Two bounds that meet', 'Uchrashadigan ikki chegara'), p: [
        T('Синус числа $\\frac1x$ около нуля мечется между $-1$ и $1$ бесконечно часто. Но если умножить его на $x$, размах колебаний станет $|x|$. Прямые $y = |x|$ и $y = -|x|$ сходятся в нуле и ведут функцию с собой.', 'The sine of $\\frac1x$ near zero jumps between $-1$ and $1$ infinitely often. But multiplied by $x$, its swing becomes $|x|$. The lines $y = |x|$ and $y = -|x|$ meet at zero and lead the function along.', '$\\frac1x$ sonining sinusi nol yaqinida $-1$ va $1$ orasida cheksiz ko‘p marta tebranadi. Lekin uni $x$ ga ko‘paytirsak, tebranish kengligi $|x|$ bo‘ladi. $y = |x|$ va $y = -|x|$ chiziqlar nolda uchrashadi va funksiyani ergashtiradi.'),
        T('Этот приём называют теоремой о зажатой функции или теоремой о двух милиционерах: два милиционера ведут задержанного, и если оба идут в участок, он тоже окажется там.', 'This technique is called the squeeze theorem or the sandwich theorem: whatever is between two slices of bread goes where the slices go.', 'Bu usul qisilgan funksiya haqidagi teorema yoki ikki militsioner teoremasi deyiladi: ikki militsioner ushlangan odamni olib boryapti, ikkalasi ham bo‘limga borsa, u ham o‘sha yerga boradi.'),
      ], f: R`g(x) \le f(x) \le q(x), \quad g \to L, \ q \to L \ \Rightarrow\ f \to L` },
      plan: [
        T('Найдите ограниченную часть: синус, косинус, $(-1)^n$, дробную часть.', 'Find the bounded part: a sine, a cosine, $(-1)^n$, a fractional part.', 'Chegaralangan qismni toping: sinus, kosinus, $(-1)^n$, kasr qism.'),
        T('Запишите для неё границы: $-1 \\le \\sin u \\le 1$.', 'Write its bounds: $-1 \\le \\sin u \\le 1$.', 'Uning chegaralarini yozing: $-1 \\le \\sin u \\le 1$.'),
        T('Умножьте на остальное. Если знак множителя неизвестен, пишите через модуль.', 'Multiply by the rest. If the sign of the factor is unknown, use the absolute value.', 'Qolganiga ko‘paytiring. Ko‘paytuvchi ishorasi noma’lum bo‘lsa, modul bilan yozing.'),
        T('Найдите пределы обеих границ. Совпали — это ответ.', 'Find the limits of both bounds. If they agree, this is the answer.', 'Ikkala chegara limitini toping. Teng chiqsa — javob shu.'),
      ],
      sheet: { head: [T('Колебание', 'Oscillation', 'Tebranish'), T('Границы', 'Bounds', 'Chegaralar'), T('Предел', 'Limit', 'Limit')], rows: [
        [R`$x\sin\dfrac1x,\ x \to 0$`, R`$\pm|x|$`, '$0$'],
        [R`$\dfrac{\cos x}{x},\ x \to +\infty$`, R`$\pm\dfrac1x$`, '$0$'],
        [R`$x^2\left(2 + \sin\dfrac1x\right),\ x \to 0$`, R`$x^2 \ ;\ 3x^2$`, '$0$'],
        [R`$\dfrac{(-1)^n}{n},\ n \to \infty$`, R`$\pm\dfrac1n$`, '$0$'],
        [R`$\sin\dfrac1x,\ x \to 0$`, R`$\pm 1$`, T('нет: границы не сходятся', 'none: the bounds do not meet', 'yo‘q: chegaralar uchrashmaydi')],
      ] },
      miss: [
        [T('«$\\sin\\frac1x$ не имеет предела, значит, и $x\\sin\\frac1x$ тоже»', '“$\\sin\\frac1x$ has no limit, so $x\\sin\\frac1x$ has none either”', '«$\\sin\\frac1x$ limiti yo‘q, demak $x\\sin\\frac1x$ niki ham yo‘q»'), T('множитель $x$ гасит колебание', 'the factor $x$ dampens the oscillation', '$x$ ko‘paytuvchi tebranishni so‘ndiradi'), R`$|x\sin\frac1x| \le |x| \to 0$`],
        [R`$\sin\dfrac1x \sim \dfrac1x,\ x \to 0$`, T('аргумент идёт к бесконечности, а не к нулю', 'the argument goes to infinity and not to zero', 'argument nolga emas, cheksizlikka boradi'), T('только границы $\\pm 1$', 'only the bounds $\\pm 1$', 'faqat $\\pm 1$ chegaralar')],
        [R`$-x \le x\sin\dfrac1x \le x$`, T('при $x < 0$ границы меняются местами', 'for $x < 0$ the bounds swap', '$x < 0$ da chegaralar o‘rin almashadi'), R`$-|x| \le x\sin\dfrac1x \le |x|$`],
        [T('границы сходятся к разным числам', 'the bounds go to different numbers', 'chegaralar har xil songa boradi'), T('зажима нет: функция может колебаться между ними', 'there is no squeeze: the function may oscillate between them', 'qisish yo‘q: funksiya ular orasida tebranishi mumkin'), T('искать более точные границы', 'look for sharper bounds', 'aniqroq chegaralarni qidirish')],
      ],
    },
  };
};
