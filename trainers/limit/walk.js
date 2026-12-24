/* =====================================================================================
 * Тренажёр «Предел»: «Разбор по шагам» задачи (MC.nnWalkP, trainers/neural-net/walkp.js) и раздел #walk страницы.
 *
 *   walkOf(p, lang) — шаги для тетради: условие и по шагу на каждый шаг ленты, с формулами листа, пояснением и вопросами.
 * Число шагов задаёт сама задача. Рисунок шага — MC.limitViews.netSvg в состоянии после этого шага.
 * Раздел страницы: переключатель формата — задачи KEYS, без закрытых шагов.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const WP = MC.nnWalkP;
  const E = MC.limit;
  const { ix, KIND } = MC.limitTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const KEYS = [['look', 'lm-look-hole'], ['algebra', 'lm-alg-quad'], ['sides', 'lm-side-jump'], ['infty', 'lm-inf-equal'], ['trig', 'lm-trig-ratio'], ['expo', 'lm-exp-bank'], ['lhop', 'lm-lh-exp'], ['eps', 'lm-eps-line'], ['seq', 'lm-seq-gd'], ['dq', 'lm-dq-square'], ['path', 'lm-path-xy'], ['squeeze', 'lm-sq-sin']];
  const SHORT = { look: ['Числами', 'By numbers', 'Sonlar bilan'], algebra: ['Сокращение', 'Cancelling', 'Qisqartirish'], sides: ['Стороны', 'Sides', 'Tomonlar'], infty: ['Бесконечность', 'Infinity', 'Cheksizlik'], trig: ['Замены', 'Replacements', 'Almashtirishlar'], expo: ['Число e', 'The number e', 'e soni'], lhop: ['Лопиталь', 'L’Hôpital', 'Lopital'], eps: ['ε и δ', 'ε and δ', 'ε va δ'], seq: ['Последовательность', 'Sequence', 'Ketma-ketlik'], dq: ['Производная', 'Derivative', 'Hosila'], path: ['Два пути', 'Two paths', 'Ikki yo‘l'], squeeze: ['Зажать', 'Squeeze', 'Qisish'] };
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');
  const PH = [{ given: 'Условие', fw: 'Решение', check: 'Итог' }, { given: 'Statement', fw: 'Solution', check: 'Result' }, { given: 'Shart', fw: 'Yechim', check: 'Natija' }];
  const GIVEN = ['Условие', 'The statement', 'Shart'];
  const SOLVE = ['Решать эту задачу в тренажёре', 'Solve this problem in the trainer', 'Bu masalani trenajyorda yechish'];
  const PICK = ['Формат', 'Format', 'Format'];
  const PICKP = ['Задача', 'Problem', 'Masala'];

  /** Вопросы: формат → основа ключа шага → [[вопрос, ответ] × …] на трёх языках. */
  const QA = {
    look: {
      s: [[[R`Почему нельзя просто подставить точку?`, R`Можно попробовать, и это первое, что стоит сделать. Но здесь получается $\tfrac00$: знаменатель обратился в ноль. Функция в этой точке не определена, а рядом с ней — определена.`]], [[R`Why not just substitute the point?`, R`One may try, and it is the first thing to do. But here it gives $\tfrac00$: the denominator became zero. The function is undefined at this point but defined near it.`]], [[R`Nega nuqtani shunchaki qo‘yib bo‘lmaydi?`, R`Sinab ko‘rish mumkin va shundan boshlash kerak. Lekin bu yerda $\tfrac00$ chiqadi: maxraj nolga aylandi. Funksiya bu nuqtada aniqlanmagan, yonida esa aniqlangan.`]]],
      's:c/0': [[[R`Что значит число, делённое на ноль?`, R`Такого числа нет, но это не конец решения. Верх рядом с точкой почти постоянен, а низ сколь угодно мал, поэтому значения растут по модулю без границы. Осталось узнать знак с каждой стороны.`]], [[R`What does a number divided by zero mean?`, R`There is no such number, but this is not the end of the solution. Near the point the numerator is almost constant while the denominator is as small as we like, so the values grow in absolute value without a bound. The sign on each side remains to be found.`]], [[R`Nolga bo‘lingan son nimani bildiradi?`, R`Bunday son yo‘q, lekin yechim shu bilan tugamaydi. Nuqta yonida surat deyarli o‘zgarmas, maxraj esa istalgancha kichik, shuning uchun qiymatlar moduli chegarasiz o‘sadi. Har tomondagi ishorani aniqlash qoldi.`]]],
      's:num': [[[R`Подстановка дала число. Зачем тогда предел?`, R`Если функция в точке непрерывна, предел равен этому числу, и подстановка — уже решение. Таблица слева и справа подтверждает, что соседи точки идут к тому же значению.`]], [[R`Substitution gave a number. Why do we need a limit then?`, R`If the function is continuous at the point, the limit equals this number, and substitution is already the solution. The table on the left and on the right confirms that the neighbours of the point go to the same value.`]], [[R`Qo‘yish son berdi. Unda limit nega kerak?`, R`Funksiya nuqtada uzluksiz bo‘lsa, limit shu songa teng va qo‘yishning o‘zi yechimdir. Chap va o‘ng jadvallar nuqta qo‘shnilari ham shu qiymatga borishini tasdiqlaydi.`]]],
      's:*': [[[R`Почему нельзя просто подставить точку?`, R`Можно попробовать, и это первое, что стоит сделать. Здесь подстановка не даёт числа, поэтому смотрим на соседей точки: куда идут значения слева и справа.`]], [[R`Why not just substitute the point?`, R`One may try, and it is the first thing to do. Here substitution gives no number, so we look at the neighbours of the point: where the values go on the left and on the right.`]], [[R`Nega nuqtani shunchaki qo‘yib bo‘lmaydi?`, R`Sinab ko‘rish mumkin va shundan boshlash kerak. Bu yerda qo‘yish son bermaydi, shuning uchun nuqtaning qo‘shnilariga qaraymiz: qiymatlar chapda va o‘ngda qayerga boradi.`]]],
      l: [[[R`Сколько чисел нужно, чтобы быть уверенным?`, R`Числа не доказывают предел, они его подсказывают. Доказывает преобразование или определение. Но если слева и справа совпали уже три знака, догадка почти всегда верна.`]], [[R`How many numbers are needed to be sure?`, R`Numbers do not prove a limit, they suggest it. A transformation or the definition proves it. But if three digits already agree on the left and on the right, the guess is almost always right.`]], [[R`Ishonch hosil qilish uchun nechta son kerak?`, R`Sonlar limitni isbotlamaydi, ular uni taxmin qilishga yordam beradi. Almashtirish yoki ta’rif isbotlaydi. Lekin chapda va o‘ngda uchta raqam mos kelsa, taxmin deyarli har doim to‘g‘ri.`]]],
      r: [[[R`Зачем считать справа, если слева уже видно?`, R`С другой стороны функция может идти в другое место. Пока стороны не сравнили, о пределе говорить рано.`]], [[R`Why compute on the right if the left is already clear?`, R`On the other side the function may go to another place. Until the sides are compared, it is too early to speak of the limit.`]], [[R`Chapdan ko‘rinib turgan bo‘lsa, nega o‘ngdan hisoblash kerak?`, R`Boshqa tomonda funksiya boshqa joyga borishi mumkin. Tomonlar solishtirilmaguncha limit haqida gapirish erta.`]]],
    },
    // вопрос к подстановке зависит от того, что она дала (S.form): ключ «шаг:форма»
    algebra: {
      s: [[[R`$\tfrac00$ — это ответ?`, R`Нет. Это сообщение, что вверху и внизу спрятан один и тот же множитель, который обращается в ноль. Его нужно найти и убрать.`]], [[R`Is $\tfrac00$ the answer?`, R`No. It is a message that the same factor, the one that becomes zero, is hidden above and below. It has to be found and removed.`]], [[R`$\tfrac00$ — javobmi?`, R`Yo‘q. Bu yuqorida va pastda nolga aylanadigan bir xil ko‘paytuvchi yashiringanini bildiradi. Uni topib, olib tashlash kerak.`]]],
      g: [[[R`Разве можно сокращать на то, что равно нулю?`, R`В самой точке нельзя, но предел её не рассматривает. При $x \ne a$ множитель не ноль, и дробь после сокращения равна прежней.`], [R`Это та же функция?`, R`Почти: она совпадает с прежней везде, кроме самой точки. Там у прежней дырка, а у новой — число.`]], [[R`May we cancel something equal to zero?`, R`Not at the point itself, but the limit does not look at it. For $x \ne a$ the factor is not zero, and the fraction after cancelling equals the old one.`], [R`Is it the same function?`, R`Almost: it equals the old one everywhere except the point itself. There the old one has a hole and the new one has a number.`]], [[R`Nolga teng narsaga qisqartirish mumkinmi?`, R`Nuqtaning o‘zida mumkin emas, lekin limit unga qaramaydi. $x \ne a$ da ko‘paytuvchi nol emas va qisqartirilgan kasr avvalgisiga teng.`], [R`Bu o‘sha funksiyami?`, R`Deyarli: nuqtaning o‘zidan boshqa hamma joyda avvalgisi bilan bir xil. U yerda avvalgisida teshik, yangisida esa son bor.`]]],
      e: [[[R`Почему теперь подставлять можно?`, R`После сокращения функция непрерывна в точке: её предел равен значению.`]], [[R`Why may we substitute now?`, R`After cancelling the function is continuous at the point: its limit equals its value.`]], [[R`Nega endi qo‘yish mumkin?`, R`Qisqartirgandan keyin funksiya nuqtada uzluksiz: limiti qiymatiga teng.`]]],
    },
    sides: {
      l: [[[R`По какой формуле считать слева?`, R`По той, что действует при $x < a$, — даже если знак равенства стоит у другой. Значение в самой точке к пределу слева не относится.`]], [[R`Which formula is used on the left?`, R`The one valid for $x < a$, even if the equality sign stands at the other. The value at the point itself does not concern the left limit.`]], [[R`Chapdan qaysi formula bo‘yicha hisoblanadi?`, R`$x < a$ da amal qiladigani bo‘yicha, tenglik belgisi boshqasida tursa ham. Nuqtaning o‘zidagi qiymat chap limitga aloqador emas.`]]],
      e: [[[R`Может ли предел существовать, если функция в точке не определена?`, R`Да. Достаточно, чтобы стороны были конечны и равны. Это и есть устранимый разрыв: дырку можно закрыть одной точкой.`]], [[R`Can the limit exist if the function is undefined at the point?`, R`Yes. It is enough that the sides are finite and equal. This is a removable discontinuity: the hole can be closed by one point.`]], [[R`Funksiya nuqtada aniqlanmagan bo‘lsa, limit mavjud bo‘lishi mumkinmi?`, R`Ha. Tomonlar chekli va teng bo‘lishi yetarli. Bu — bartaraf etiladigan uzilish: teshikni bitta nuqta bilan yopish mumkin.`]]],
    },
    infty: {
      s: [[[R`Почему $\tfrac{\infty}{\infty}$ не равно единице?`, R`Бесконечности разные: одна функция может расти вдвое быстрее другой. Отношение показывает эту разницу.`]], [[R`Why is $\tfrac{\infty}{\infty}$ not equal to one?`, R`The infinities differ: one function may grow twice as fast as the other. The ratio shows this difference.`]], [[R`Nega $\tfrac{\infty}{\infty}$ birga teng emas?`, R`Cheksizliklar har xil: bir funksiya boshqasidan ikki baravar tez o‘sishi mumkin. Nisbat shu farqni ko‘rsatadi.`]]],
      's:inf-inf': [[[R`Почему $\infty - \infty$ не равно нулю?`, R`Обе части растут, но между ними может оставаться зазор: постоянный, растущий или исчезающий. Его и нужно найти, а для этого разность превращают в дробь.`]], [[R`Why is $\infty - \infty$ not equal to zero?`, R`Both parts grow, but a gap may remain between them: constant, growing or vanishing. This gap is what we look for, and to find it the difference is turned into a fraction.`]], [[R`Nega $\infty - \infty$ nolga teng emas?`, R`Ikkala qism ham o‘sadi, lekin ular orasida farq qolishi mumkin: o‘zgarmas, o‘suvchi yoki yo‘qoluvchi. Aynan shu farq izlanadi, buning uchun ayirma kasrga aylantiriladi.`]]],
      d: [[[R`Куда делись остальные слагаемые?`, R`После деления на старшую степень от каждого осталась дробь вида $\tfrac{c}{x^m}$. При огромном $x$ она почти ноль.`]], [[R`Where did the other terms go?`, R`After dividing by the highest power each of them became a fraction like $\tfrac{c}{x^m}$. For a huge $x$ it is almost zero.`]], [[R`Qolgan hadlar qayerga ketdi?`, R`Eng katta darajaga bo‘lgandan keyin har biridan $\tfrac{c}{x^m}$ ko‘rinishidagi kasr qoldi. Juda katta $x$ da u deyarli nol.`]]],
      e: [[[R`Достигает ли функция своего предела?`, R`Не обязана. Она может подходить к асимптоте сколь угодно близко и никогда её не коснуться, а может и пересекать её много раз.`]], [[R`Does the function reach its limit?`, R`It does not have to. It may come as close to the asymptote as we like and never touch it, or it may cross it many times.`]], [[R`Funksiya o‘z limitiga yetadimi?`, R`Shart emas. U asimptotaga istalgancha yaqin kelib, unga hech tegmasligi yoki uni ko‘p marta kesib o‘tishi mumkin.`]]],
    },
    trig: {
      q: [[[R`Почему угол обязательно в радианах?`, R`Радиан — это длина дуги единичной окружности. Только в этих единицах дуга и синус маленького угла почти равны. В градусах появился бы множитель $\tfrac{\pi}{180}$.`]], [[R`Why must the angle be in radians?`, R`A radian is the length of the arc of the unit circle. Only in these units are the arc and the sine of a small angle almost equal. In degrees a factor $\tfrac{\pi}{180}$ would appear.`]], [[R`Nega burchak albatta radianda?`, R`Radian — birlik aylana yoyining uzunligi. Faqat shu birliklarda yoy va kichik burchak sinusi deyarli teng. Gradusda $\tfrac{\pi}{180}$ ko‘paytuvchi paydo bo‘lar edi.`]]],
      m: [[[R`Всегда ли можно заменять?`, R`В произведении и дроби — да. В сумме — нет: главные части могут взаимно уничтожиться, и ответ определят те, что мы отбросили.`]], [[R`May we always replace?`, R`In a product and a fraction, yes. In a sum, no: the leading parts may cancel each other, and the parts we dropped decide the answer.`]], [[R`Har doim almashtirish mumkinmi?`, R`Ko‘paytma va kasrda — ha. Yig‘indida — yo‘q: bosh qismlar o‘zaro yo‘qolishi va javobni tashlab yuborilganlar hal qilishi mumkin.`]]],
    },
    expo: {
      s: [[[R`Единица в любой степени — единица. Почему ответ другой?`, R`Основание — не единица, оно только идёт к ней. Крошечное отличие умножается само на себя огромное число раз и успевает накопиться.`]], [[R`One to any power is one. Why is the answer different?`, R`The base is not one, it only tends to it. A tiny difference is compounded a huge number of times and has time to accumulate.`]], [[R`Bir istalgan darajada bir. Nega javob boshqa?`, R`Asos bir emas, u faqat birga intiladi. Juda kichik farq juda ko‘p marta ko‘payib, to‘planib ulguradi.`]]],
      u: [[[R`Откуда берётся $e$?`, R`Из второго замечательного предела $(1 + u)^{1/u}\to e$. Мы записали степень так, чтобы он появился, а остаток показателя — это $u\,v$.`]], [[R`Where does $e$ come from?`, R`From the second remarkable limit $(1 + u)^{1/u}\to e$. We wrote the power so that it appears, and what remains in the exponent is $u\,v$.`]], [[R`$e$ qayerdan keladi?`, R`Ikkinchi ajoyib limitdan: $(1 + u)^{1/u}\to e$. Darajani u paydo bo‘ladigan qilib yozdik, ko‘rsatkichda qolgani esa $u\,v$.`]]],
    },
    lhop: {
      r: [[[R`Почему берём производные порознь, а не производную дроби?`, R`Сравниваем две скорости: числителя и знаменателя. Производная дроби отвечает на другой вопрос — как меняется само отношение.`], [R`Можно ли применять правило ещё раз?`, R`Да, если снова получилось $\tfrac00$ или $\tfrac{\infty}{\infty}$. Если неопределённости уже нет, следующее применение даст неверный ответ.`]], [[R`Why take the derivatives separately and not the derivative of the fraction?`, R`We compare two speeds: that of the numerator and that of the denominator. The derivative of the fraction answers another question: how the ratio itself changes.`], [R`May the rule be applied again?`, R`Yes, if $\tfrac00$ or $\tfrac{\infty}{\infty}$ appeared again. If the form is no longer indeterminate, another application gives a wrong answer.`]], [[R`Nega hosilalar alohida olinadi, kasrning hosilasi emas?`, R`Ikki tezlikni solishtiramiz: surat va maxrajnikini. Kasr hosilasi boshqa savolga — nisbatning o‘zi qanday o‘zgarishiga javob beradi.`], [R`Qoidani yana qo‘llash mumkinmi?`, R`Ha, agar yana $\tfrac00$ yoki $\tfrac{\infty}{\infty}$ chiqqan bo‘lsa. Aniqmaslik qolmagan bo‘lsa, keyingi qo‘llash noto‘g‘ri javob beradi.`]]],
    },
    eps: {
      l: [[[R`Зачем раскладывать разность $f(x) - L$?`, R`Нам управлять можно только расстоянием $|x - a|$. Нужно выделить его в ошибке, чтобы увидеть, как одно зависит от другого.`]], [[R`Why factor the difference $f(x) - L$?`, R`The only thing we control is the distance $|x - a|$. It has to be singled out in the error to see how one depends on the other.`]], [[R`Nega $f(x) - L$ ayirmani ko‘paytuvchilarga ajratamiz?`, R`Biz faqat $|x - a|$ masofani boshqara olamiz. Biri ikkinchisiga qanday bog‘liqligini ko‘rish uchun uni xatodan ajratib olish kerak.`]]],
      d: [[[R`Подойдёт ли $\delta$ меньше?`, R`Да, любое меньшее положительное. Внутри узкого окна ошибка тем более мала. А вот большее — не обязательно.`]], [[R`Will a smaller $\delta$ do?`, R`Yes, any smaller positive one. Inside a narrower window the error is all the more small. A larger one may not do.`]], [[R`Kichikroq $\delta$ ham bo‘ladimi?`, R`Ha, istalgan kichikroq musbat son. Torroq oyna ichida xato yana ham kichik. Kattasi esa bo‘lmasligi mumkin.`]]],
    },
    seq: {
      l: [[[R`Чем предел последовательности отличается от предела функции?`, R`Номер принимает только целые значения и уходит только в $+\infty$. В остальном вопрос тот же: куда всё идёт.`]], [[R`How does the limit of a sequence differ from the limit of a function?`, R`The number takes only integer values and goes only to $+\infty$. Otherwise the question is the same: where is it all going.`]], [[R`Ketma-ketlik limiti funksiya limitidan nimasi bilan farq qiladi?`, R`Raqam faqat butun qiymatlarni oladi va faqat $+\infty$ ga ketadi. Qolganida savol bir xil: hammasi qayerga boryapti.`]]],
      n: [[[R`Почему все следующие члены тоже подходят?`, R`Расстояние до предела дальше не растёт больше $\varepsilon$: мы нашли номер, после которого неравенство выполняется всегда, а не один раз.`]], [[R`Why do all the following terms fit too?`, R`From there on the distance to the limit never exceeds $\varepsilon$: we found a number after which the inequality holds always and not just once.`]], [[R`Nega keyingi barcha hadlar ham mos keladi?`, R`Undan keyin limitgacha masofa $\varepsilon$ dan oshmaydi: biz tengsizlik bir marta emas, doim bajariladigan raqamni topdik.`]]],
    },
    dq: {
      s: [[[R`Почему сразу нельзя взять $h = 0$?`, R`Тогда обе точки секущей совпали бы, и через одну точку прошла бы любая прямая. Поэтому деление на ноль здесь не случайность, а честный ответ «направление не задано».`]], [[R`Why can we not take $h = 0$ at once?`, R`Then both points of the secant would coincide, and any line goes through one point. So the division by zero is not an accident but an honest answer: “the direction is not given”.`]], [[R`Nega darhol $h = 0$ ni olib bo‘lmaydi?`, R`Unda kesuvchining ikkala nuqtasi ustma-ust tushardi, bitta nuqtadan esa istalgan to‘g‘ri chiziq o‘tadi. Shuning uchun nolga bo‘lish — «yo‘nalish berilmagan» degan halol javob.`]]],
      q: [[[R`Почему в числителе всегда найдётся множитель $h$?`, R`При $h = 0$ числитель равен $f(a) - f(a) = 0$. Значит, $h$ — его множитель, и его можно вынести.`]], [[R`Why is there always a factor $h$ in the numerator?`, R`At $h = 0$ the numerator is $f(a) - f(a) = 0$. So $h$ is its factor and can be taken out.`]], [[R`Nega suratda har doim $h$ ko‘paytuvchi topiladi?`, R`$h = 0$ da surat $f(a) - f(a) = 0$ ga teng. Demak, $h$ — uning ko‘paytuvchisi va uni chiqarish mumkin.`]]],
      n: [[[R`Производная — это предел?`, R`Да, предел наклонов секущих. Все правила дифференцирования получены из таких пределов.`]], [[R`Is the derivative a limit?`, R`Yes, the limit of the slopes of secants. All differentiation rules come from such limits.`]], [[R`Hosila — limitmi?`, R`Ha, kesuvchilar qiyaliklarining limiti. Barcha differensiallash qoidalari shunday limitlardan olingan.`]]],
    },
    path: {
      p: [[[R`Зачем подставлять путь?`, R`На пути обе переменные зависят от одного $t$, и предел становится обычным, с одной переменной.`]], [[R`Why substitute the path?`, R`On a path both variables depend on one $t$, and the limit becomes an ordinary one, with one variable.`]], [[R`Yo‘lni nega qo‘yamiz?`, R`Yo‘lda ikkala o‘zgaruvchi bitta $t$ ga bog‘liq va limit bitta o‘zgaruvchili oddiy limitga aylanadi.`]]],
      e: [[[R`Если на всех проверенных путях одно число, предел есть?`, R`Ещё нет. Путей бесконечно много, и подвести может непроверенный. Существование доказывают оценкой отклонения сразу по всей окружности.`]], [[R`If all the checked paths give one number, does the limit exist?`, R`Not yet. There are infinitely many paths, and an unchecked one may fail. Existence is proved by bounding the deviation on the whole circle at once.`]], [[R`Tekshirilgan barcha yo‘llarda bitta son chiqsa, limit bormi?`, R`Hali yo‘q. Yo‘llar cheksiz ko‘p, tekshirilmagani boshqa son berishi mumkin. Mavjudlik butun aylanadagi og‘ishni birdaniga baholash bilan isbotlanadi.`]]],
    },
    squeeze: {
      b: [[[R`Как догадаться, чем ограничить?`, R`Найдите колеблющуюся часть: синус и косинус всегда между $-1$ и $1$. Всё остальное оставьте как есть.`]], [[R`How do we guess the bounds?`, R`Find the oscillating part: sine and cosine are always between $-1$ and $1$. Leave everything else as it is.`]], [[R`Chegarani qanday topamiz?`, R`Tebranadigan qismni toping: sinus va kosinus doim $-1$ va $1$ orasida. Qolganini o‘zgartirmang.`]]],
      e: [[[R`Что, если границы идут к разным числам?`, R`Тогда теорема ничего не говорит. Предел может быть любым между ними или не существовать. Нужны другие границы.`]], [[R`What if the bounds go to different numbers?`, R`Then the theorem says nothing. The limit may be anything between them or may not exist. Other bounds are needed.`]], [[R`Chegaralar turli sonlarga borsa-chi?`, R`Unda teorema hech narsa demaydi. Limit ular orasidagi istalgan son bo‘lishi yoki mavjud bo‘lmasligi mumkin. Boshqa chegaralar kerak.`]]],
    },
  };

  function walkOf(p, lang) {
    const G = MC.limitTrainer._pure;
    const i = ix(lang);
    const D = E.dataOf(p);
    const S = G.statement(p, lang);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const used = new Set();
    const form = D.lm.f && D.lm.pt && QA[p.kind]['s'] ? MC.limSeries.form(D.lm.f, D.lm.pt, D.lm.v) : '';
    // основной ответ look.s — про 0/0, infty.s — про ∞/∞; для других форм — свой вариант
    const base = { look: '0/0', infty: 'inf/inf' }[p.kind];
    const pickQ = (b) => (b === 's' && base && form !== base ? QA[p.kind]['s:' + form] || QA[p.kind]['s:*'] : null) || QA[p.kind][b];
    const qa = (key) => { const b = key.replace(/\d+$/, ''); const q = pickQ(b); if (!q || used.has(b)) return []; used.add(b); return q[i].map(([x, ...a]) => ({ q: x, a })); };
    const steps = [{ id: 'given', phase: 'given', title: GIVEN[i], tex: [S.formula], text: [S.task].concat(S.extra || []), qa: [], round: [], keys: [], hl: null, gphase: 'given' }];
    const last = D.steps[D.steps.length - 1].key;
    D.steps.forEach((s) => {
      const st = plan.get(s.key);
      const ex = G.explain(p, s.key, lang);
      steps.push({
        id: s.key, phase: s.key === last ? 'check' : 'fw', title: st.title, tex: MC.limitSheet.linesOf(p, s.key, lang).filter((l) => l.tex).map((l) => l.tex),
        text: [G.stepIntro(p, st, lang, 'guided')].concat(ex ? [ex] : []), qa: qa(s.key), round: [], keys: [s.key], hl: null, gphase: s.key,
      });
    });
    steps.forEach((x, k) => { x.n = k + 1; x.of = steps.length; });
    return { t: 0, count: steps.length, steps, table: null, arch: KIND[LG[i]][p.kind], nt: (v) => G.ntex(v, lang, 4), gv: (v) => G.ntex(v, lang, 8) };
  }
  const TX = {
    ru: {
      about: (n, a) => 'Ваша задача целиком (' + a + ') — разбор из ' + n + ' ' + ruSteps(n) + '. Число шагов задаёт сама задача. Шаги, которые вы ещё не решили, закрыты.',
      aboutSolo: (n) => 'Каждый шаг — формулы для тетради, рисунок в этом состоянии и вопросы, которые обычно возникают. Всего шагов: ' + n + '.',
      phase: PH[0], solve: SOLVE[0], printSub: (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Предел»',
    },
    en: {
      about: (n, a) => 'Your whole problem (' + a + ') in ' + n + ' steps. The problem sets the number of steps. The steps you have not solved yet are closed.',
      aboutSolo: (n) => 'Every step has formulas for your notebook, the figure in this state and the questions that usually come up. Steps in total: ' + n + '.',
      phase: PH[1], solve: SOLVE[1], printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · practice “Limit”',
    },
    uz: {
      about: (n, a) => 'Masalangiz to‘liq (' + a + ') — ' + n + ' qadamli tahlil. Qadamlar sonini masalaning o‘zi belgilaydi. Hali yechmagan qadamlaringiz yopiq.',
      aboutSolo: (n) => 'Har bir qadamda daftar uchun formulalar, shu holatdagi rasm va odatda tug‘iladigan savollar bor. Jami qadamlar: ' + n + '.',
      phase: PH[2], solve: SOLVE[2], printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Limit» mashqi',
    },
  };
  E.KINDS.forEach((k) => { WP.ADAPT[k] = { single: true, walkOf, views: () => MC.limitViews, TX, core: () => MC.limitTrainer._pure }; });

  function mountPage() {
    const host = root.document && root.document.getElementById('lm-walk');
    if (!host || host.childNodes.length) return;
    const G = MC.limitTrainer._pure;
    const lang = MC.lang || 'ru';
    const bank = G.bankProblems(lang);
    const box = MC.h('div', {});
    // у тренажёра одной составляющей — все её задачи из общего набора, под своими названиями
    const PART = MC.limitPart;
    const keys = PART ? bank.filter((p) => (MC.limitBank || []).some((q) => q.key === p.key)).map((p) => [p.key, p.key, p.title]) : KEYS.map(([k, key]) => [k, key, SHORT[k][ix(lang)]]);
    const store = PART ? PART.id + '-walk' : 'lm-walk';
    let cur = (MC.storage.get(store, null) || {}).k;
    if (!keys.some(([k]) => k === cur)) cur = keys[0][0];
    let w = null;
    const seg = MC.h('div', { class: 'tr-seg tk-algs', role: 'radiogroup', 'aria-label': (PART ? PICKP : PICK)[ix(lang)] }, keys.map(([k, , name]) => {
      const b = MC.h('button', { type: 'button', role: 'radio', 'data-k': k }, name);
      b.addEventListener('click', () => { cur = k; MC.storage.set(store, { k }); draw(); });
      return b;
    }));
    function draw() {
      if (w && w.destroy) w.destroy();
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === cur)));
      const p = bank.find((q) => q.key === keys.find(([k]) => k === cur)[1]);
      w = WP.mount(p, { lang, G, solo: true, mode: 'guided', ask: MC.assistant && MC.assistant.ask ? (t) => MC.assistant.ask(t) : null });
      const b = MC.ui.button(SOLVE[ix(lang)], { small: true, icon: 'arrow' });
      b.addEventListener('click', () => { root.location.hash = 'share=' + G.encodeShare([p], 'train'); });
      box.replaceChildren(w.el, MC.h('p', { class: 'nn-wk-solve' }, b));
    }
    draw();
    host.append(seg, box);
  }
  MC.limitWalk = { KEYS, QA, walkOf, mountPage, SHORT };
  if (root.document && MC.bus) MC.bus.on('pageready', mountPage);
})(typeof window !== 'undefined' ? window : globalThis);
