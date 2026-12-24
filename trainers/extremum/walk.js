/* =====================================================================================
 * Тренажёр «Экстремумы»: «Разбор по шагам» задачи (MC.nnWalkP, trainers/neural-net/walkp.js) и раздел #walk страницы.
 *
 *   walkOf(p, lang) — шаги для тетради: условие и по шагу на каждый шаг ленты, с формулами листа, пояснением и вопросами.
 * Число шагов задаёт сама задача. Рисунок шага — MC.extViews.netSvg в состоянии после этого шага.
 * Раздел страницы: переключатель формата — задачи KEYS, без закрытых шагов.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const WP = MC.nnWalkP;
  const E = MC.extremum;
  const { ix, KIND, LG } = MC.extTexts;
  const R = String.raw;
  const KEYS = [['plot', 'g-stairs'], ['crit', 'c-cubic'], ['kink', 'k-w'], ['second', 's-double'], ['seg', 'o-long'], ['line', 'l-ray'], ['param', 'p-cubic'], ['opt', 'q-box'], ['two', 't-folium'], ['lagr', 'm-circle']].map(([k, id]) => [k, 'ex-' + id]);
  const SHORT = { plot: ['График', 'Graph', 'Grafik'], crit: ['Знак f′', 'Sign of f′', 'f′ ishorasi'], kink: ['Излом', 'Corner', 'Sinish'], second: ['Чаша или горка', 'Cup or hill', 'Kosa yoki tepalik'], seg: ['Отрезок', 'Segment', 'Kesma'], line: ['Луч', 'Ray', 'Nur'], param: ['Параметры', 'Parameters', 'Parametrlar'], opt: ['Лучший вариант', 'The best choice', 'Eng yaxshi variant'], two: ['Две переменные', 'Two variables', 'Ikki o‘zgaruvchi'], lagr: ['С условием', 'With a constraint', 'Shart bilan'] };
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');
  const PH = [{ given: 'Условие', fw: 'Решение', check: 'Итог' }, { given: 'Statement', fw: 'Solution', check: 'Result' }, { given: 'Shart', fw: 'Yechim', check: 'Natija' }];
  const GIVEN = ['Условие', 'The statement', 'Shart'];
  const SOLVE = ['Решать эту задачу в тренажёре', 'Solve this problem in the trainer', 'Bu masalani trenajyorda yechish'];
  const PICK = ['Формат', 'Format', 'Format'];
  /** Вопросы: формат → ключ шага без номера → [[вопрос, ответ] на трёх языках, …]. */
  const q3 = (q, a) => [q, a];
  const COMMON = {
    d: [q3(['Зачем вообще производная, если есть график?', 'Why the derivative if there is a graph?', 'Grafik bor bo‘lsa, hosila nega kerak?'], [R`График показывает экстремум приблизительно и только в том окне, которое вы нарисовали. Нули производной дают точное место и не дают пропустить точку за краем рисунка.`, R`A graph shows an extremum approximately and only in the window you have drawn. The zeros of the derivative give the exact place and do not let you miss a point beyond the edge.`, R`Grafik ekstremumni taxminan va faqat siz chizgan oynada ko‘rsatadi. Hosila nollari aniq joyni beradi va rasm chetidan tashqaridagi nuqtani o‘tkazib yubormaydi.`])],
    c: [q3([R`Почему ищем именно $f' = 0$?`, R`Why do we look for $f' = 0$?`, R`Nega aynan $f' = 0$ ni izlaymiz?`], [R`Если $f'(x_0) > 0$, то чуть правее функция выше, а чуть левее ниже — экстремума нет. Так же при $f'(x_0) < 0$. Остаются только точки, где производная ноль или её нет.`, R`If $f'(x_0) > 0$, the function is higher just to the right and lower just to the left, so there is no extremum. The same for $f'(x_0) < 0$. Only the points where the derivative is zero or does not exist remain.`, R`$f'(x_0) > 0$ bo‘lsa, sal o‘ngda funksiya balandroq, sal chapda pastroq — ekstremum yo‘q. $f'(x_0) < 0$ da ham shunday. Faqat hosila nol yoki mavjud bo‘lmagan nuqtalar qoladi.`])],
    s: [q3(['Почему хватает одной пробной точки на промежуток?', 'Why is one test point per interval enough?', 'Nega har oraliqda bitta sinov nuqtasi yetadi?'], [R`Производная непрерывна внутри промежутка и нигде не равна нулю, поэтому сменить знак ей негде. Каков знак в одной точке, таков он и во всех.`, R`The derivative is continuous inside the interval and is never zero there, so it has no place to change its sign. The sign at one point is the sign at all of them.`, R`Hosila oraliq ichida uzluksiz va hech qayerda nolga teng emas, shuning uchun ishorasini almashtiradigan joy yo‘q. Bitta nuqtadagi ishora — hammasidagi ishora.`])],
    t: [q3(['Бывает ли нуль производной без экстремума?', 'Can the derivative be zero without an extremum?', 'Hosila nol bo‘lib, ekstremum bo‘lmasligi mumkinmi?'], [R`Да. У $x^3$ в нуле производная равна нулю, но функция растёт и до, и после. Экстремум есть только там, где знак сменился.`, R`Yes. The derivative of $x^3$ is zero at zero, but the function increases both before and after. There is an extremum only where the sign has changed.`, R`Ha. $x^3$ ning noldagi hosilasi nolga teng, lekin funksiya undan oldin ham, keyin ham o‘sadi. Ekstremum faqat ishora almashgan joyda bor.`])],
  };
  const QA = {
    plot: {
      t: [q3(['С чем сравнивать вершину?', 'What do we compare a vertex with?', 'Uchni nima bilan solishtiramiz?'], ['Только с ближайшими соседями слева и справа. Далёкие точки графика на локальный экстремум не влияют.', 'Only with the nearest neighbours on the left and on the right. Distant points of the graph do not affect a local extremum.', 'Faqat chap va o‘ngdagi eng yaqin qo‘shnilar bilan. Grafikning uzoq nuqtalari lokal ekstremumga ta’sir qilmaydi.'])],
      l: [q3(['Может ли локальный минимум быть выше локального максимума?', 'Can a local minimum be above a local maximum?', 'Lokal minimum lokal maksimumdan baland bo‘lishi mumkinmi?'], ['Да, если они в разных местах графика. Слово «локальный» и означает: сравниваем только рядом.', 'Yes, if they are in different parts of the graph. The word “local” means exactly this: we compare only nearby.', 'Ha, agar ular grafikning turli joylarida bo‘lsa. «Lokal» so‘zi shuni bildiradi: faqat yonidagilar bilan solishtiramiz.'])],
      g: [q3(['Почему смотрим и на концы?', 'Why do we look at the ends too?', 'Nega uchlarga ham qaraymiz?'], ['Глобальный экстремум — лучшее значение на всём отрезке, а отрезок включает концы. Там график может оказаться выше любого холма.', 'A global extremum is the best value on the whole segment, and the segment includes its ends. The graph may be higher there than any hill.', 'Global ekstremum — butun kesmadagi eng yaxshi qiymat, kesmaga esa uchlari ham kiradi. U yerda grafik har qanday tepalikdan baland bo‘lishi mumkin.'])],
    },
    crit: COMMON,
    kink: {
      c: [q3(['Почему точку без производной нельзя пропустить?', 'Why must a point without a derivative not be missed?', 'Nega hosilasiz nuqtani o‘tkazib yuborish mumkin emas?'], [R`Правило «$f' = 0$» работает только там, где производная есть. У $|x|$ минимум в нуле, а нуля у производной нет вовсе.`, R`The rule “$f' = 0$” works only where the derivative exists. $|x|$ has a minimum at zero while its derivative is never zero.`, R`«$f' = 0$» qoidasi faqat hosila bor joyda ishlaydi. $|x|$ ning minimumi nolda, hosilasi esa umuman nolga teng bo‘lmaydi.`])],
      k: [q3(['Что говорят два разных наклона?', 'What do two different slopes tell us?', 'Ikki xil qiyalik nimani bildiradi?'], ['Общей касательной нет, поэтому нет и производной. Если наклоны разных знаков, график повернул — это экстремум. Если одного знака, он лишь сменил крутизну.', 'There is no common tangent, so there is no derivative. If the slopes have different signs, the graph has turned, and it is an extremum. If the signs are the same, only the steepness has changed.', 'Umumiy urinma yo‘q, demak, hosila ham yo‘q. Qiyaliklar turli ishorali bo‘lsa, grafik burilgan — bu ekstremum. Bir xil ishorali bo‘lsa, faqat tikligi o‘zgargan.'])],
      s: COMMON.s,
    },
    second: {
      c: COMMON.c,
      b: [q3(['Что показывает вторая производная?', 'What does the second derivative show?', 'Ikkinchi hosila nimani ko‘rsatadi?'], ['Как меняется наклон. Наклон увеличивается — график изгибается чашей, уменьшается — горкой.', 'How the slope changes. If the slope increases, the graph bends like a cup; if it decreases, like a hill.', 'Qiyalik qanday o‘zgarishini. Qiyalik ortsa, grafik kosadek egiladi, kamaysa — tepalikdek.'])],
      e: [q3([R`Почему при $f'' > 0$ минимум, а не максимум?`, R`Why does $f'' > 0$ mean a minimum and not a maximum?`, R`Nega $f'' > 0$ da maksimum emas, minimum?`], [R`Наклон в точке равен нулю и увеличивается. Значит, слева он был отрицательным, справа станет положительным: спуск, затем подъём.`, R`The slope at the point is zero and increasing. So it was negative on the left and becomes positive on the right: down, then up.`, R`Nuqtadagi qiyalik nolga teng va ortmoqda. Demak, chapda manfiy edi, o‘ngda musbat bo‘ladi: avval tushish, keyin ko‘tarilish.`])],
      n: [q3([R`$f'' = 0$ — значит, экстремума нет?`, R`Does $f'' = 0$ mean there is no extremum?`, R`$f'' = 0$ bo‘lsa, ekstremum yo‘qmi?`], [R`Нет, это значит «признак не отвечает». У $x^4$ в нуле минимум, у $x^3$ экстремума нет, а вторая производная у обеих ноль. Решает первая ненулевая: чётный номер — экстремум, нечётный — нет.`, R`No, it means “the test gives no answer”. $x^4$ has a minimum at zero, $x^3$ has no extremum, and both second derivatives are zero. The first non-zero derivative decides: an even number gives an extremum, an odd one does not.`, R`Yo‘q, bu «alomat javob bermaydi» degani. $x^4$ ning nolda minimumi bor, $x^3$ ning ekstremumi yo‘q, ikkinchi hosila esa ikkalasida nol. Birinchi noldan farqli hosila hal qiladi: raqami juft bo‘lsa — ekstremum, toq bo‘lsa — yo‘q.`])],
    },
    seg: {
      c: [q3(['Почему точки вне отрезка отбрасываем?', 'Why do we drop the points outside the segment?', 'Nega kesmadan tashqaridagi nuqtalarni tashlaymiz?'], ['Нас спрашивают только о значениях на отрезке. Точка снаружи может быть сколь угодно хорошей, но взять её нельзя.', 'We are asked only about the values on the segment. A point outside may be as good as you like, but it is not allowed.', 'Bizdan faqat kesmadagi qiymatlar so‘ralgan. Tashqaridagi nuqta istagancha yaxshi bo‘lishi mumkin, lekin uni olib bo‘lmaydi.'])],
      v: [q3(['Почему здесь не нужны знаки производной?', 'Why are the signs of the derivative not needed here?', 'Nega bu yerda hosila ishoralari kerak emas?'], ['Непрерывная функция на отрезке всегда достигает наибольшего и наименьшего значения, и это бывает либо в критической точке, либо на конце. Кандидатов мало — достаточно сравнить числа.', 'A continuous function on a segment always attains its greatest and smallest values, and this happens either at a critical point or at an end. There are few candidates, so comparing numbers is enough.', 'Kesmada uzluksiz funksiya eng katta va eng kichik qiymatiga doim erishadi, bu esa yo kritik nuqtada, yo uchda bo‘ladi. Nomzodlar kam — sonlarni solishtirish kifoya.'])],
    },
    line: {
      e: [q3(['Зачем пределы на краях?', 'Why the limits at the borders?', 'Chetlardagi limitlar nega kerak?'], ['Край не входит в множество, подставить его нельзя. Но функция может подходить там к значению, которое лучше всех внутренних, — предел это и покажет.', 'The border does not belong to the set, so it cannot be substituted. But the function may approach there a value better than all the inner ones, and the limit shows it.', 'Chet to‘plamga kirmaydi, uni qo‘yib bo‘lmaydi. Lekin funksiya u yerda barcha ichki qiymatlardan yaxshiroq qiymatga yaqinlashishi mumkin — limit shuni ko‘rsatadi.'])],
      g: [q3(['Чем верхняя граница отличается от максимума?', 'How does the upper bound differ from the maximum?', 'Yuqori chegara maksimumdan nimasi bilan farq qiladi?'], ['Максимум — значение, которое функция принимает. Верхняя граница — число, выше которого она не поднимается, даже если до него самого не доходит.', 'The maximum is a value the function takes. The upper bound is a number it never exceeds, even if it never reaches it.', 'Maksimum — funksiya qabul qiladigan qiymat. Yuqori chegara — funksiya undan oshmaydigan son, unga yetib bormasa ham.'])],
    },
    param: {
      q: [q3(['Сколько условий даёт экстремум с известным значением?', 'How many conditions does an extremum with a known value give?', 'Qiymati ma’lum ekstremum nechta shart beradi?'], [R`Два: $f'(x_0) = 0$ и $f(x_0) = y_0$. Поэтому двух букв одна такая точка хватает.`, R`Two: $f'(x_0) = 0$ and $f(x_0) = y_0$. So one such point is enough for two letters.`, R`Ikkita: $f'(x_0) = 0$ va $f(x_0) = y_0$. Shuning uchun ikki harfga bitta shunday nuqta yetadi.`])],
      t: [q3(['Зачем проверка, если буквы уже найдены?', 'Why check if the letters are already found?', 'Harflar topilgan bo‘lsa, tekshirish nega kerak?'], [R`Мы использовали только $f' = 0$, а это условие необходимое. В найденной точке мог оказаться не тот экстремум или перегиб.`, R`We used only $f' = 0$, which is a necessary condition. The point might have turned out to be the wrong extremum or an inflection.`, R`Biz faqat $f' = 0$ dan foydalandik, bu esa zaruriy shart. Topilgan nuqtada boshqa turdagi ekstremum yoki egilish chiqishi mumkin edi.`])],
    },
    opt: {
      m: [q3(['Зачем убирать одну из переменных?', 'Why remove one of the variables?', 'Nega o‘zgaruvchilardan birini yo‘qotamiz?'], ['Производная по одной переменной отвечает на вопрос о функции одной переменной. Условие связывает x и y, поэтому свободна только одна из них.', 'The ordinary derivative answers a question about a function of one variable. The condition links x and y, so only one of them is free.', 'Oddiy hosila bitta o‘zgaruvchili funksiya haqidagi savolga javob beradi. Shart x va y ni bog‘laydi, shuning uchun faqat bittasi erkin.'])],
      o: [q3(['Зачем область, если ответ и так внутри?', 'Why the domain if the answer is inside anyway?', 'Javob baribir ichida bo‘lsa, soha nega kerak?'], ['Она отсекает корни, у которых нет смысла: отрицательную длину или нулевую сторону. И напоминает проверить края.', 'It cuts off the roots that make no sense, such as a negative length or a zero side. And it reminds us to check the borders.', 'U ma’nosiz ildizlarni kesib tashlaydi: manfiy uzunlik yoki nol tomon. Va chetlarni tekshirishni eslatadi.'])],
      g: [q3(['Почему единственный экстремум сразу глобальный?', 'Why is a single extremum global at once?', 'Nega yagona ekstremum darhol global?'], ['До него функция идёт в одну сторону, после него — в другую, и больше нигде не поворачивает. Лучше этой точки взяться неоткуда.', 'The function goes one way before it and the other way after it and never turns again. There is nowhere for a better point to come from.', 'Undan oldin funksiya bir tomonga, keyin boshqa tomonga boradi va boshqa hech qayerda burilmaydi. Bu nuqtadan yaxshirog‘i paydo bo‘ladigan joy yo‘q.'])],
    },
    two: {
      c: [q3(['Почему обе частные производные должны быть нулями?', 'Why must both partial derivatives be zero?', 'Nega ikkala xususiy hosila ham nol bo‘lishi kerak?'], ['Если хотя бы одна не ноль, вдоль этой оси поверхность наклонена: в одну сторону выше, в другую ниже. Экстремума там нет.', 'If at least one is not zero, the surface is inclined along that axis: higher one way, lower the other. There is no extremum.', 'Kamida bittasi nol bo‘lmasa, sirt shu o‘q bo‘ylab og‘ma: bir tomonda balandroq, boshqa tomonda pastroq. U yerda ekstremum yo‘q.'])],
      p: [q3([R`Почему не хватает знаков $A$ и $C$?`, R`Why are the signs of $A$ and $C$ not enough?`, R`Nega $A$ va $C$ ishoralari yetmaydi?`], [R`Они говорят об изгибе только вдоль осей. Наискосок поверхность может падать, и это видно по $B$. Поэтому смотрят на $D = AC - B^2$.`, R`They describe the bend only along the axes. Diagonally the surface may fall, and $B$ shows it. That is why we look at $D = AC - B^2$.`, R`Ular faqat o‘qlar bo‘ylab egilish haqida gapiradi. Qiyalama yo‘nalishda sirt pasayishi mumkin, buni $B$ ko‘rsatadi. Shuning uchun $D = AC - B^2$ ga qaraladi.`])],
    },
    lagr: {
      c: [q3(['Почему градиенты должны быть параллельны?', 'Why must the gradients be parallel?', 'Nega gradiyentlar parallel bo‘lishi kerak?'], [R`Градиент $g$ перпендикулярен линии условия. Если $\nabla f$ не параллелен ему, у него есть часть вдоль линии, и шаг туда увеличит $f$.`, R`The gradient of $g$ is perpendicular to the constraint line. If $\nabla f$ is not parallel to it, it has a part along the line, and a step that way increases $f$.`, R`$g$ gradiyenti shart chizig‘iga perpendikulyar. $\nabla f$ unga parallel bo‘lmasa, uning chiziq bo‘ylab qismi bor va o‘sha tomonga qadam $f$ ni oshiradi.`])],
      l: [q3([R`Что значит число $\lambda$?`, R`What does the number $\lambda$ mean?`, R`$\lambda$ soni nimani bildiradi?`], [R`Насколько изменится лучший результат, если условие $c$ увеличить на единицу. В экономике это называют теневой ценой ограничения.`, R`How much the best result changes if the constraint $c$ is increased by one. In economics it is called the shadow price of the constraint.`, R`$c$ shart birga oshirilsa, eng yaxshi natija qanchaga o‘zgarishini. Iqtisodda buni cheklovning soyaviy narxi deyiladi.`])],
      g: [q3(['Почему максимума может не быть?', 'Why may there be no maximum?', 'Nega maksimum bo‘lmasligi mumkin?'], ['Прямая уходит в бесконечность, и вместе с ней может уходить функция. На замкнутой линии, например на окружности, есть и максимум, и минимум.', 'A straight line goes to infinity, and the function may go with it. On a closed line, such as a circle, there is both a maximum and a minimum.', 'To‘g‘ri chiziq cheksizlikka ketadi, funksiya ham u bilan ketishi mumkin. Yopiq chiziqda, masalan, aylanada maksimum ham, minimum ham bor.'])],
    },
  };

  function walkOf(p, lang) {
    const G = MC.extTrainer._pure;
    const i = ix(lang);
    const D = E.dataOf(p);
    const S = G.statement(p, lang);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const used = new Set();
    const qa = (key) => { const b = key.replace(/\d+$/, ''); const q = QA[p.kind][b]; if (!q || used.has(b)) return []; used.add(b); return q.map(([x, a]) => ({ q: x[i], a: [a[i]] })); };
    const steps = [{ id: 'given', phase: 'given', title: GIVEN[i], tex: [S.formula], text: [S.task].concat(S.extra || []), qa: [], round: [], keys: [], hl: null, gphase: 'given' }];
    const last = D.steps[D.steps.length - 1].key;
    D.steps.forEach((s) => {
      const st = plan.get(s.key);
      const ex = G.explain(p, s.key, lang);
      steps.push({
        id: s.key, phase: s.key === last ? 'check' : 'fw', title: st.title, tex: MC.extSheet.linesOf(p, s.key, lang).filter((l) => l.tex).map((l) => l.tex),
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
      phase: PH[0], solve: SOLVE[0], printSub: (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Экстремумы»',
    },
    en: {
      about: (n, a) => 'Your whole problem (' + a + ') in ' + n + ' steps. The problem sets the number of steps. The steps you have not solved yet are closed.',
      aboutSolo: (n) => 'Every step has formulas for your notebook, the figure in this state and the questions that usually come up. Steps in total: ' + n + '.',
      phase: PH[1], solve: SOLVE[1], printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · practice “Extrema”',
    },
    uz: {
      about: (n, a) => 'Masalangiz to‘liq (' + a + ') — ' + n + ' qadamli tahlil. Qadamlar sonini masalaning o‘zi belgilaydi. Hali yechmagan qadamlaringiz yopiq.',
      aboutSolo: (n) => 'Har bir qadamda daftar uchun formulalar, shu holatdagi rasm va odatda tug‘iladigan savollar bor. Jami qadamlar: ' + n + '.',
      phase: PH[2], solve: SOLVE[2], printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Ekstremumlar» mashqi',
    },
  };
  E.KINDS.forEach((k) => { WP.ADAPT[k] = { single: true, walkOf, views: () => MC.extViews, TX, core: () => MC.extTrainer._pure }; });

  function mountPage() {
    const host = root.document && root.document.getElementById('ex-walk');
    if (!host || host.childNodes.length) return;
    const G = MC.extTrainer._pure;
    const lang = MC.lang || 'ru';
    const bank = G.bankProblems(lang);
    const box = MC.h('div', {});
    let cur = (MC.storage.get('ex-walk', null) || {}).k;
    if (!KEYS.some(([k]) => k === cur)) cur = 'crit';
    let w = null;
    const seg = MC.h('div', { class: 'tr-seg tk-algs', role: 'radiogroup', 'aria-label': PICK[ix(lang)] }, KEYS.map(([k]) => {
      const b = MC.h('button', { type: 'button', role: 'radio', 'data-k': k }, SHORT[k][ix(lang)]);
      b.addEventListener('click', () => { cur = k; MC.storage.set('ex-walk', { k }); draw(); });
      return b;
    }));
    function draw() {
      if (w && w.destroy) w.destroy();
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === cur)));
      const p = bank.find((q) => q.key === KEYS.find(([k]) => k === cur)[1]);
      w = WP.mount(p, { lang, G, solo: true, mode: 'guided', ask: MC.assistant && MC.assistant.ask ? (t) => MC.assistant.ask(t) : null });
      const b = MC.ui.button(SOLVE[ix(lang)], { small: true, icon: 'arrow' });
      b.addEventListener('click', () => { root.location.hash = 'share=' + G.encodeShare([p], 'train'); });
      box.replaceChildren(w.el, MC.h('p', { class: 'nn-wk-solve' }, b));
    }
    draw();
    host.append(seg, box);
  }
  MC.extWalk = { KEYS, QA, walkOf, mountPage, SHORT };
  if (root.document && MC.bus) MC.bus.on('pageready', mountPage);
})(typeof window !== 'undefined' ? window : globalThis);
