/* =====================================================================================
 * Тренажёр «Экстремумы»: условие, памятка, смысл шага, итог и таблицы ядра на трёх языках.
 * Подключается после steptext.js и help.js. MC.extTexts → {statement, howto, explain, summary, tables, KIND, …}.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const X = MC.expr;
  const E = MC.extremum;
  const T0 = MC.extTexts;
  const { split, ix, LG, S: STEP } = T0;
  const R = String.raw;
  const DEC = (l) => (l === 'en' ? '.' : ',');
  const sep = (l) => (l === 'en' ? R`,\ ` : R`;\ `);
  const m$ = (s) => '$' + s + '$';
  const tx = (a, l) => X.toTeX(a, DEC(l));
  const { nt, ptT } = E;

  /* ------------------------------------ названия ------------------------------------ */
  const KIND = split({
    plot: ['Читаем график', 'Reading a graph', 'Grafikni o‘qiymiz'],
    crit: ['Критические точки', 'Critical points', 'Kritik nuqtalar'],
    kink: ['Излом и остриё', 'Corners and cusps', 'Sinish va o‘tkir uch'],
    second: ['Вторая производная', 'The second derivative', 'Ikkinchi hosila'],
    seg: ['Отрезок: наибольшее и наименьшее', 'A segment: greatest and smallest', 'Kesma: eng katta va eng kichik'],
    line: ['Интервал, луч, прямая', 'Interval, ray, line', 'Interval, nur, to‘g‘ri chiziq'],
    param: ['Найти параметры', 'Find the parameters', 'Parametrlarni topish'],
    opt: ['Задача на оптимизацию', 'An optimisation problem', 'Optimallashtirish masalasi'],
    two: ['Две переменные: седло', 'Two variables: the saddle', 'Ikki o‘zgaruvchi: egar'],
    lagr: ['Условный экстремум', 'Constrained extremum', 'Shartli ekstremum'],
  });
  const KDESC = split({
    plot: ['По графику без формулы: где локальные максимумы и минимумы, где глобальные и при чём тут концы отрезка.', 'From a graph without a formula: where the local maxima and minima are, where the global ones are and what the ends have to do with it.', 'Formulasiz grafik bo‘yicha: lokal maksimum va minimumlar qayerda, globallari qayerda va kesma uchlarining bunga nima aloqasi bor.'],
    crit: ['Производная, её нули, знаки на промежутках, тип каждой точки и значения.', 'The derivative, its zeros, the signs on the intervals, the type of every point and the values.', 'Hosila, uning nollari, oraliqlardagi ishoralar, har bir nuqta turi va qiymatlar.'],
    kink: ['Модуль и корень: производной в точке нет, а экстремум может быть. Наклоны слева и справа.', 'An absolute value and a root: there is no derivative at the point, but there may be an extremum. The slopes on both sides.', 'Modul va ildiz: nuqtada hosila yo‘q, ekstremum esa bo‘lishi mumkin. Chap va o‘ngdagi qiyaliklar.'],
    second: ['Чаша или горка: тип точки по одному числу, а если оно ноль — по старшей производной.', 'A cup or a hill: the type of a point from one number, and if it is zero, from a higher derivative.', 'Kosa yoki tepalik: nuqta turi bitta son bo‘yicha, u nol bo‘lsa — yuqori hosila bo‘yicha.'],
    seg: ['Глобальные максимум и минимум на отрезке: критические точки внутри и оба конца.', 'The global maximum and minimum on a segment: the critical points inside and both ends.', 'Kesmadagi global maksimum va minimum: ichidagi kritik nuqtalar va ikkala uchi.'],
    line: ['Конец не входит или его нет вовсе: точные границы и вопрос, достигаются ли они.', 'An end is excluded or does not exist at all: the exact bounds and whether they are attained.', 'Uchi kirmaydi yoki umuman yo‘q: aniq chegaralar va ularga erishiladimi.'],
    param: ['Обратная задача: экстремум известен, найти числа в формуле и проверить себя.', 'The inverse problem: the extremum is known, find the numbers in the formula and check yourself.', 'Teskari masala: ekstremum ma’lum, formuladagi sonlarni topish va o‘zini tekshirish.'],
    opt: ['От текста к функции: связь величин, область, лучшая точка и ответ на вопрос.', 'From words to a function: the link between quantities, the domain, the best point and the answer.', 'Matndan funksiyaga: kattaliklar aloqasi, soha, eng yaxshi nuqta va savolga javob.'],
    two: ['Частные производные, матрица Гессе и три вида точек: вершина, дно, седло.', 'Partial derivatives, the Hessian and three kinds of points: a peak, a bottom, a saddle.', 'Xususiy hosilalar, Gesse matritsasi va nuqtaning uch turi: cho‘qqi, tub, egar.'],
    lagr: ['Лучшее значение на заданной линии: параллельные градиенты и множитель Лагранжа.', 'The best value on a given line: parallel gradients and the Lagrange multiplier.', 'Berilgan chiziqdagi eng yaxshi qiymat: parallel gradiyentlar va Lagranj ko‘paytuvchisi.'],
  });
  const T3 = { ru: {}, en: {}, uz: {} };
  const INTRO = { ru: {}, en: {}, uz: {} };
  const HINT = { ru: {}, en: {}, uz: {} };
  Object.keys(STEP).forEach((k) => LG.forEach((l, i) => { T3[l][k] = STEP[k][0][i]; INTRO[l][k] = STEP[k][1][i]; HINT[l][k] = STEP[k][2][i]; }));

  /* ------------------------------------ условие ------------------------------------ */
  const C = split({
    plot: ['Найдите по графику все локальные и глобальные максимумы и минимумы.', 'Find all local and global maxima and minima from the graph.', 'Grafikdan barcha lokal va global maksimum va minimumlarni toping.'],
    crit: ['Найдите критические точки, знаки производной и все экстремумы.', 'Find the critical points, the signs of the derivative and all extrema.', 'Kritik nuqtalarni, hosila ishoralarini va barcha ekstremumlarni toping.'],
    kink: ['Найдите все критические точки, в том числе без производной, и определите тип каждой.', 'Find all critical points, those without a derivative included, and determine the type of each.', 'Barcha kritik nuqtalarni, hosilasizlarini ham toping va har birining turini aniqlang.'],
    second: ['Определите тип каждой критической точки по второй производной.', 'Determine the type of every critical point from the second derivative.', 'Har bir kritik nuqta turini ikkinchi hosila bo‘yicha aniqlang.'],
    seg: ['Найдите наибольшее и наименьшее значение функции на отрезке.', 'Find the greatest and the smallest value of the function on the segment.', 'Funksiyaning kesmadagi eng katta va eng kichik qiymatini toping.'],
    line: ['Найдите точные границы функции и выясните, достигаются ли они.', 'Find the exact bounds of the function and decide whether they are attained.', 'Funksiyaning aniq chegaralarini toping va ularga erishiladimi, aniqlang.'],
    param: ['Найдите числа в формуле, при которых условие выполняется.', 'Find the numbers in the formula for which the condition holds.', 'Shart bajariladigan formuladagi sonlarni toping.'],
    max: ['Найдите $x$ и $y$, при которых $Q$ наибольшая.', 'Find $x$ and $y$ for which $Q$ is greatest.', '$Q$ eng katta bo‘ladigan $x$ va $y$ ni toping.'],
    min: ['Найдите $x$ и $y$, при которых $Q$ наименьшая.', 'Find $x$ and $y$ for which $Q$ is smallest.', '$Q$ eng kichik bo‘ladigan $x$ va $y$ ni toping.'],
    two: ['Найдите критические точки и тип каждой: максимум, минимум или седло.', 'Find the critical points and the type of each: a maximum, a minimum or a saddle.', 'Kritik nuqtalarni va har birining turini toping: maksimum, minimum yoki egar.'],
    lagr: ['Найдите максимум и минимум функции на линии условия.', 'Find the maximum and the minimum of the function on the constraint line.', 'Funksiyaning shart chizig‘idagi maksimum va minimumini toping.'],
    nodes: ['Вершины графика', 'The vertices of the graph', 'Grafik uchlari'],
    lineG: ['Между ними график идёт по прямой.', 'Between them the graph goes along straight lines.', 'Ular orasida grafik to‘g‘ri chiziq bo‘ylab boradi.'],
    locG: ['Концы отрезка участвуют только в споре за глобальный экстремум.', 'The ends of the segment compete only for the global extremum.', 'Kesma uchlari faqat global ekstremum uchun bahsda qatnashadi.'],
    many: ['Несколько точек пишите через точку с запятой. Если точек нет — «нет».', 'Separate several points with commas. If there are none, write “none”.', 'Bir necha nuqtani nuqtali vergul bilan yozing. Nuqta bo‘lmasa — «yo‘q».'],
    manyP: ['Точки пишите в скобках: $(1; 2)$. Их может быть несколько.', 'Write the points in brackets: $(1, 2)$. There may be several.', 'Nuqtalarni qavsda yozing: $(1; 2)$. Ular bir nechta bo‘lishi mumkin.'],
    noVal: ['Наибольшего или наименьшего значения может и не быть.', 'The greatest or the smallest value may be missing.', 'Eng katta yoki eng kichik qiymat bo‘lmasligi ham mumkin.'],
    noL: ['Если максимума или минимума нет, напишите «нет».', 'If there is no maximum or no minimum, write “none”.', 'Maksimum yoki minimum bo‘lmasa, «yo‘q» deb yozing.'],
    cond: [(x, y) => 'В точке ' + x + ' у функции экстремум' + (y ? ', равный ' + y : '') + '.', (x, y) => 'The function has an extremum at ' + x + (y ? ' equal to ' + y : '') + '.', (x, y) => x + ' nuqtada funksiyaning ' + (y ? y + ' ga teng ' : '') + 'ekstremumi bor.'],
    cond2: [(x) => 'У функции экстремумы в точках ' + x + '.', (x) => 'The function has extrema at the points ' + x + '.', (x) => 'Funksiyaning ' + x + ' nuqtalarda ekstremumi bor.'],
    on: ['Условие', 'The constraint', 'Shart'],
  });
  function statement(p, l) {
    const L = C[l] || C.ru;
    const s = p[p.kind];
    const k = p.kind;
    const M = E.dataOf(p).lm;
    const o = (formula, task, extra, short) => ({ formula, short: short || formula, task, extra: extra.filter(Boolean) });
    const f1 = (n = 'x') => 'f(' + n + ') = ';
    const f2 = 'f(x' + (l === 'en' ? ', ' : '; ') + 'y) = ';
    if (k === 'plot') { const q = M.G.nodes; const seg = R`x \in [` + nt(q[0].x, l) + sep(l) + nt(q[q.length - 1].x, l) + ']'; return o('y = f(x),\\quad ' + seg, L.plot, [L.nodes + ': ' + q.map((z) => m$(ptT(z, l))).join(', ') + '. ' + L.lineG, L.locG], seg); }
    if (k === 'crit' || k === 'kink' || k === 'second') return o(f1() + tx(M.f, l), L[k], [L.many]);
    if (k === 'seg') return o(f1() + tx(M.f, l) + R`,\quad x \in ` + E.setTex(M.set, l), L.seg, [L.many]);
    if (k === 'line') return o(f1() + tx(M.f, l) + R`,\quad x \in ` + E.setTex(M.set, l), L.line, [L.noVal, L.many]);
    if (k === 'param') {
      const c = M.plan.conds;
      const plain = c.length > 1 && c.every((q) => q.y === undefined);
      return o(f1() + tx(M.plan.f, l), L.param, plain ? [L.cond2(c.map((q) => m$('x = ' + nt(q.x, l))).join(l === 'en' ? ' and ' : l === 'uz' ? ' va ' : ' и '))] : c.map((q) => L.cond(m$('x = ' + nt(q.x, l)), q.y === undefined ? '' : m$(nt(q.y, l)))));
    }
    if (k === 'opt') { const t = 'Q = ' + tx(M.plan.q, l); return o(t + ' \\to \\' + s.goal, L[s.goal], []); }
    if (k === 'two') return o(f2 + tx(M.f, l), L.two, [L.manyP]);
    return o(f2 + tx(M.f, l) + R`,\quad ` + tx(M.plan.g, l) + ' = ' + nt(M.plan.c, l), L.lagr, [L.manyP, L.noL]);
  }

  /* ------------------------------------ памятка ------------------------------------ */
  const H3 = (t, items) => ({ t, items });
  const HOW = {
    plot: H3(['Локальный и глобальный — в чём разница', 'Local and global: what is the difference', 'Lokal va global — farqi nimada'], [
      ['Локальный максимум: рядом нет никого выше. Как вершина холма — выше соседних мест, но не обязательно выше всех гор.', 'A local maximum: nobody nearby is higher. Like the top of a hill — above the places around it, but not necessarily above all mountains.', 'Lokal maksimum: yaqinida undan baland yo‘q. Tepalik cho‘qqisi kabi — atrofidan baland, lekin hamma tog‘lardan baland bo‘lishi shart emas.'],
      ['Глобальный максимум: выше нет нигде на всём отрезке.', 'A global maximum: nowhere on the whole segment is higher.', 'Global maksimum: butun kesmada undan baland joy yo‘q.'],
      ['Локальных бывает много, а глобальное наибольшее значение одно. Правда, достигаться оно может в нескольких точках.', 'There may be many local ones, but the global greatest value is one. It may, however, be attained at several points.', 'Lokallari ko‘p bo‘lishi mumkin, global eng katta qiymat esa bitta. Ammo unga bir necha nuqtada erishilishi mumkin.'],
      ['Глобальный экстремум ищите среди локальных и концов отрезка.', 'Look for the global extremum among the local ones and the ends of the segment.', 'Global ekstremumni lokallar va kesma uchlari orasidan qidiring.']]),
    crit: H3(['Поиск экстремумов в четыре хода', 'Finding extrema in four moves', 'Ekstremumlarni to‘rt qadamda topish'], [
      [R`Найдите $f'(x)$.`, R`Find $f'(x)$.`, R`$f'(x)$ ni toping.`],
      [R`Решите $f'(x) = 0$ — это кандидаты.`, R`Solve $f'(x) = 0$: these are the candidates.`, R`$f'(x) = 0$ ni yeching — bular nomzodlar.`],
      [R`Расставьте знаки $f'$ между ними.`, R`Put the signs of $f'$ between them.`, R`Ular orasiga $f'$ ishoralarini qo‘ying.`],
      [R`$+ \to -$ — максимум, $- \to +$ — минимум, знак тот же — экстремума нет.`, R`$+ \to -$ is a maximum, $- \to +$ is a minimum, the same sign means no extremum.`, R`$+ \to -$ — maksimum, $- \to +$ — minimum, ishora o‘sha — ekstremum yo‘q.`]]),
    kink: H3(['Экстремум без производной', 'An extremum without a derivative', 'Hosilasiz ekstremum'], [
      [R`Критическая точка — это $f' = 0$ или «$f'$ не существует».`, R`A critical point is $f' = 0$ or “$f'$ does not exist”.`, R`Kritik nuqta — $f' = 0$ yoki «$f'$ mavjud emas».`],
      ['Модуль даёт излом там, где под ним ноль.', 'An absolute value gives a corner where the expression under it is zero.', 'Modul ostidagi ifoda nol bo‘lgan joyda sinish beradi.'],
      [R`Корень $\sqrt[3]{u^2}$ даёт остриё: с двух сторон наклоны бесконечны и противоположны.`, R`The root $\sqrt[3]{u^2}$ gives a cusp: the slopes on both sides are infinite and opposite.`, R`$\sqrt[3]{u^2}$ ildiz o‘tkir uch beradi: ikki tomonda qiyaliklar cheksiz va qarama-qarshi.`],
      ['Правило знаков работает и здесь: смотрите на производную слева и справа.', 'The rule of signs works here too: look at the derivative on the left and on the right.', 'Ishoralar qoidasi bu yerda ham ishlaydi: chap va o‘ngdagi hosilaga qarang.']]),
    second: H3(['Чаша или горка', 'A cup or a hill', 'Kosa yoki tepalik'], [
      [R`Найдите точки, где $f'(x) = 0$.`, R`Find the points where $f'(x) = 0$.`, R`$f'(x) = 0$ bo‘ladigan nuqtalarni toping.`],
      [R`Посчитайте в каждой $f''(x)$.`, R`Compute $f''(x)$ at each of them.`, R`Har birida $f''(x)$ ni hisoblang.`],
      ['Плюс — чаша, внутри минимум. Минус — горка, сверху максимум.', 'Plus is a cup with a minimum inside. Minus is a hill with a maximum on top.', 'Plyus — kosa, ichida minimum. Minus — tepalik, ustida maksimum.'],
      ['Ноль — признак молчит. Берите следующие производные или смотрите на смену знака первой.', 'Zero means the test is silent. Take the next derivatives or look at the change of sign of the first one.', 'Nol — alomat jim. Keyingi hosilalarni oling yoki birinchisining ishora almashishiga qarang.']]),
    seg: H3(['Наибольшее и наименьшее на отрезке', 'Greatest and smallest on a segment', 'Kesmada eng katta va eng kichik'], [
      ['Непрерывная функция на отрезке обязательно принимает и наибольшее, и наименьшее значение (теорема Вейерштрасса).', 'A continuous function on a segment always takes its greatest and its smallest value (the Weierstrass theorem).', 'Uzluksiz funksiya kesmada eng katta va eng kichik qiymatini albatta qabul qiladi (Veyershtrass teoremasi).'],
      ['Кандидаты: критические точки внутри отрезка и оба конца.', 'The candidates are the critical points inside the segment and both ends.', 'Nomzodlar: kesma ichidagi kritik nuqtalar va ikkala uch.'],
      ['Посчитайте функцию во всех кандидатах.', 'Compute the function at all candidates.', 'Funksiyani barcha nomzodlarda hisoblang.'],
      ['Сравните числа. Выяснять тип каждой точки не нужно.', 'Compare the numbers. There is no need to find the type of each point.', 'Sonlarni solishtiring. Har bir nuqta turini aniqlash shart emas.']]),
    line: H3(['Когда концов нет', 'When there are no ends', 'Uchlar bo‘lmaganda'], [
      ['Теорема Вейерштрасса требует отрезка. На интервале и на прямой наибольшего значения может не быть.', 'The Weierstrass theorem needs a segment. On an interval and on the line there may be no greatest value.', 'Veyershtrass teoremasi kesma talab qiladi. Intervalda va to‘g‘ri chiziqda eng katta qiymat bo‘lmasligi mumkin.'],
      ['Вместо значений на концах посчитайте пределы.', 'Compute limits instead of the values at the ends.', 'Uchlardagi qiymatlar o‘rniga limitlarni hisoblang.'],
      [R`$\sup f$ и $\inf f$ — самое большое и самое маленькое среди значений и пределов.`, R`$\sup f$ and $\inf f$ are the largest and the smallest among the values and the limits.`, R`$\sup f$ va $\inf f$ — qiymatlar va limitlar orasidagi eng kattasi va eng kichigi.`],
      ['Граница достигается, только если это значение в настоящей точке множества.', 'A bound is attained only if it is the value at a real point of the set.', 'Chegaraga faqat u to‘plamning haqiqiy nuqtasidagi qiymat bo‘lsa erishiladi.']]),
    param: H3(['От экстремума к формуле', 'From an extremum to a formula', 'Ekstremumdan formulaga'], [
      [R`Экстремум гладкой функции в $x_0$ даёт уравнение $f'(x_0) = 0$.`, R`An extremum of a smooth function at $x_0$ gives the equation $f'(x_0) = 0$.`, R`Silliq funksiyaning $x_0$ dagi ekstremumi $f'(x_0) = 0$ tenglamani beradi.`],
      [R`Известное значение даёт второе уравнение: $f(x_0) = y_0$.`, R`A known value gives the second equation: $f(x_0) = y_0$.`, R`Ma’lum qiymat ikkinchi tenglamani beradi: $f(x_0) = y_0$.`],
      ['Решите систему относительно букв.', 'Solve the system for the letters.', 'Sistemani harflarga nisbatan yeching.'],
      [R`Проверьте: $f'(x_0) = 0$ ещё не гарантирует экстремум.`, R`Check: $f'(x_0) = 0$ does not yet guarantee an extremum.`, R`Tekshiring: $f'(x_0) = 0$ hali ekstremumni kafolatlamaydi.`]]),
    opt: H3(['Как решать текстовую задачу', 'How to solve a word problem', 'Matnli masalani qanday yechish kerak'], [
      [R`Что нужно сделать наибольшим или наименьшим? Это $Q$.`, R`What must be greatest or smallest? This is $Q$.`, R`Nimani eng katta yoki eng kichik qilish kerak? Bu $Q$.`],
      [R`Что дано числом? Это связь $x$ и $y$.`, R`What is given by a number? This is the link between $x$ and $y$.`, R`Son bilan nima berilgan? Bu $x$ va $y$ aloqasi.`],
      [R`Оставьте в $Q$ одну переменную и найдите, какие $x$ возможны.`, R`Keep one variable in $Q$ and find which $x$ are possible.`, R`$Q$ da bitta o‘zgaruvchi qoldiring va qaysi $x$ mumkinligini toping.`],
      ['Найдите лучшую точку, проверьте её тип и ответьте на вопрос задачи.', 'Find the best point, check its type and answer the question of the problem.', 'Eng yaxshi nuqtani toping, turini tekshiring va masala savoliga javob bering.']]),
    two: H3(['Вершина, дно или седло', 'A peak, a bottom or a saddle', 'Cho‘qqi, tub yoki egar'], [
      [R`Решите $f_x = 0$ и $f_y = 0$ вместе.`, R`Solve $f_x = 0$ and $f_y = 0$ together.`, R`$f_x = 0$ va $f_y = 0$ ni birga yeching.`],
      [R`В каждой точке найдите $A = f_{xx}$, $B = f_{xy}$, $C = f_{yy}$ и $D = AC - B^2$.`, R`At every point find $A = f_{xx}$, $B = f_{xy}$, $C = f_{yy}$ and $D = AC - B^2$.`, R`Har bir nuqtada $A = f_{xx}$, $B = f_{xy}$, $C = f_{yy}$ va $D = AC - B^2$ ni toping.`],
      [R`$D < 0$ — седло: вдоль одного направления вверх, вдоль другого вниз.`, R`$D < 0$ is a saddle: up along one direction and down along another.`, R`$D < 0$ — egar: bir yo‘nalishda yuqoriga, boshqasida pastga.`],
      [R`$D > 0$: при $A > 0$ минимум, при $A < 0$ максимум. $D = 0$ — признак молчит.`, R`$D > 0$: a minimum for $A > 0$, a maximum for $A < 0$. $D = 0$ means the test is silent.`, R`$D > 0$: $A > 0$ da minimum, $A < 0$ da maksimum. $D = 0$ — alomat jim.`]]),
    lagr: H3(['Метод множителей Лагранжа', 'The method of Lagrange multipliers', 'Lagranj ko‘paytuvchilari usuli'], [
      ['Представьте, что идёте по тропинке на склоне. Самая высокая точка тропинки — там, где она касается линии одной высоты.', 'Imagine walking along a path on a slope. The highest point of the path is where it touches a line of equal height.', 'Qiyalikdagi so‘qmoqdan ketayotganingizni tasavvur qiling. So‘qmoqning eng baland nuqtasi u bir xil balandlik chizig‘iga urinadigan joyda.'],
      [R`Касание означает $\nabla f = \lambda\nabla g$.`, R`Tangency means $\nabla f = \lambda\nabla g$.`, R`Urinish $\nabla f = \lambda\nabla g$ deganidir.`],
      [R`Решите это вместе с условием $g = c$.`, R`Solve this together with the constraint $g = c$.`, R`Buni $g = c$ shart bilan birga yeching.`],
      [R`Сравните значения $f$ в найденных точках. На бесконечной линии проверьте, что происходит далеко.`, R`Compare the values of $f$ at the points found. On an infinite line check what happens far away.`, R`Topilgan nuqtalardagi $f$ qiymatlarini solishtiring. Cheksiz chiziqda uzoqda nima bo‘lishini tekshiring.`]]),
  };
  const HL = ['Урок', 'Lesson', 'Dars'];
  function howto(p, lang) {
    const i = ix(lang);
    const h = HOW[p.kind];
    const les = /two|lagr/.test(p.kind) ? '6.1' : '2.2';
    return { title: h.t[i], items: h.items.map((x) => x[i]), lesson: les, anchor: null, link: HL[i] + ' ' + les };
  }

  /* ------------------------------------ смысл шага ------------------------------------ */
  const EX = split({
    gt: [(a, b) => 'Вершин-максимумов: ' + a + ', вершин-минимумов: ' + b + '. На непрерывном графике они чередуются: между двумя вершинами холмов всегда есть низина.', (a, b) => 'Maxima among the vertices: ' + a + ', minima: ' + b + '. On a continuous graph they alternate: between two hilltops there is always a valley.', (a, b) => 'Maksimum uchlar: ' + a + ', minimum uchlar: ' + b + '. Uzluksiz grafikda ular almashib keladi: ikki tepalik orasida doim pastlik bor.'],
    gl: ['Каждая такая точка — лучшая только в своей окрестности. Кто победит на всём отрезке, пока неизвестно.', 'Every such point is the best only in its neighbourhood. Who wins on the whole segment is not known yet.', 'Har bir bunday nuqta faqat o‘z atrofida eng yaxshi. Butun kesmada kim yutishi hali noma’lum.'],
    gLow: [(a, b) => 'Посмотрите: локальный минимум ' + a + ' выше локального максимума ' + b + '. Слово «минимум» говорит только о соседях.', (a, b) => 'Look: the local minimum ' + a + ' is higher than the local maximum ' + b + '. The word “minimum” speaks only about the neighbours.', (a, b) => 'Qarang: lokal minimum ' + a + ' lokal maksimum ' + b + ' dan baland. «Minimum» so‘zi faqat qo‘shnilar haqida.'],
    gg: [(n) => 'Глобальное значение одно, а точек, где оно достигается, бывает несколько: здесь у максимума их ' + n[0] + ', у минимума — ' + n[1] + '.', (n) => 'The global value is one, but the points where it is attained may be several: here the maximum has ' + n[0] + ' and the minimum has ' + n[1] + '.', (n) => 'Global qiymat bitta, unga erishiladigan nuqtalar esa bir nechta bo‘lishi mumkin: bu yerda maksimumda ' + n[0] + ' ta, minimumda ' + n[1] + ' ta.'],
    wEnd: ['Экстремум на конце отрезка — глобальный, но не локальный: справа или слева от него графика просто нет.', 'An extremum at an end of the segment is global but not local: on one side of it the graph simply does not exist.', 'Kesma uchidagi ekstremum — global, lekin lokal emas: uning bir tomonida grafik shunchaki yo‘q.'],
    wIn: ['Глобальный экстремум внутри отрезка — всегда ещё и локальный.', 'A global extremum inside the segment is always a local one too.', 'Kesma ichidagi global ekstremum doim lokal ham bo‘ladi.'],
    d: ['Знак этой формулы — направление движения функции, а её нули — места остановки.', 'The sign of this formula is the direction in which the function moves, and its zeros are the stops.', 'Bu formulaning ishorasi — funksiya harakati yo‘nalishi, nollari esa to‘xtash joylari.'],
    dn: ['Производная нигде не равна нулю, значит, на этом множестве функция идёт только в одну сторону.', 'The derivative is never zero, so on this set the function goes only one way.', 'Hosila hech qayerda nol emas, demak bu to‘plamda funksiya faqat bir tomonga boradi.'],
    c: [(n) => 'Кандидатов: ' + n + '. Равенство нулю — необходимое условие, но не достаточное: среди них может оказаться точка без экстремума.', (n) => 'Candidates: ' + n + '. Being zero is a necessary condition, not a sufficient one: a point without an extremum may be among them.', (n) => 'Nomzodlar: ' + n + '. Nolga tenglik — zarur shart, yetarli emas: ular orasida ekstremumsiz nuqta bo‘lishi mumkin.'],
    cp: [(x) => 'В точке ' + x + ' функция не определена, поэтому в список она не входит. Но знак производной по разные стороны от неё может быть разным — её тоже отмечаем на прямой.', (x) => 'The function is undefined at ' + x + ', so it is not in the list. But the sign of the derivative may differ on its two sides, so it is marked on the line too.', (x) => x + ' nuqtada funksiya aniqlanmagan, shuning uchun ro‘yxatga kirmaydi. Ammo uning ikki tomonida hosila ishorasi har xil bo‘lishi mumkin — uni ham chiziqda belgilaymiz.'],
    s: ['Это и есть карта функции: по ней видно весь график без единого вычисленного значения.', 'This is the map of the function: it shows the whole graph without a single computed value.', 'Bu funksiya xaritasi: undan bironta qiymat hisoblamay butun grafik ko‘rinadi.'],
    tn: [(x) => 'В точке ' + x + ' касательная горизонтальна, но функция продолжает идти в ту же сторону: экстремума нет.', (x) => 'At ' + x + ' the tangent is horizontal, but the function keeps going the same way: there is no extremum.', (x) => x + ' nuqtada urinma gorizontal, lekin funksiya o‘sha tomonga ketaveradi: ekstremum yo‘q.'],
    tw: [(x) => 'В точке ' + x + ' производной нет, но функция продолжает идти в ту же сторону: излом есть, экстремума нет.', (x) => 'At ' + x + ' there is no derivative, but the function keeps going the same way: there is a corner but no extremum.', (x) => x + ' nuqtada hosila yo‘q, lekin funksiya o‘sha tomonga ketaveradi: sinish bor, ekstremum yo‘q.'],
    t: ['В каждой точке знак сменился, поэтому все они — экстремумы.', 'The sign has changed at every point, so all of them are extrema.', 'Har bir nuqtada ishora almashdi, shuning uchun hammasi ekstremum.'],
    v: ['Проверьте, согласуются ли значения со знаками: на промежутке, где функция растёт, правое значение больше левого.', 'Check that the values agree with the signs: on an interval where the function increases, the right value is larger than the left one.', 'Qiymatlar ishoralarga mosligini tekshiring: funksiya o‘sadigan oraliqda o‘ng qiymat chapidan katta.'],
    vp: ['Минимум может оказаться выше максимума: между ними функция уходит в бесконечность.', 'The minimum may be higher than the maximum: between them the function goes to infinity.', 'Minimum maksimumdan baland bo‘lishi mumkin: ular orasida funksiya cheksizlikka ketadi.'],
    kc: ['Если искать только нули производной, точки из второго списка потеряются. А экстремум часто стоит именно там.', 'If you look only for the zeros of the derivative, the points of the second list are lost. And the extremum is often right there.', 'Faqat hosila nollari qidirilsa, ikkinchi ro‘yxatdagi nuqtalar yo‘qoladi. Ekstremum esa ko‘pincha aynan o‘sha yerda.'],
    kkN: [(a, b) => 'Слева наклон ' + a + ', справа ' + b + '. Одной касательной нет, поэтому и производной нет.', (a, b) => 'The slope is ' + a + ' on the left and ' + b + ' on the right. There is no single tangent, so there is no derivative.', (a, b) => 'Chapda qiyalik ' + a + ', o‘ngda ' + b + '. Yagona urinma yo‘q, shuning uchun hosila ham yo‘q.'],
    kkI: ['Касательная здесь вертикальна: наклон бесконечен, а бесконечность — не значение производной.', 'The tangent is vertical here: the slope is infinite, and infinity is not a value of the derivative.', 'Bu yerda urinma vertikal: qiyalik cheksiz, cheksizlik esa hosila qiymati emas.'],
    dd: ['Положительная вторая производная — наклон растёт, график загибается вверх. Отрицательная — вниз.', 'A positive second derivative means the slope grows and the graph bends up. A negative one means it bends down.', 'Musbat ikkinchi hosila — qiyalik o‘sadi, grafik yuqoriga egiladi. Manfiy — pastga.'],
    e2: ['Хватило одного числа на точку: знаки на промежутках искать не пришлось.', 'One number per point was enough: there was no need for the signs on the intervals.', 'Har nuqtaga bitta son yetdi: oraliqlardagi ishoralarni qidirish shart bo‘lmadi.'],
    e2s: ['Там, где получился ноль, признак молчит. Это не значит «экстремума нет» — просто нужен другой способ.', 'Where zero came out the test is silent. This does not mean “no extremum”: another way is needed.', 'Nol chiqqan joyda alomat jim. Bu «ekstremum yo‘q» degani emas — boshqa usul kerak.'],
    n: [(k, odd) => 'Первая ненулевая производная имеет номер ' + k + '. ' + (odd ? 'Он нечётный: рядом с точкой график похож на кубическую параболу и проходит насквозь.' : 'Он чётный: рядом с точкой график похож на параболу, только дно у него более плоское.'), (k, odd) => 'The first non-zero derivative has the number ' + k + '. ' + (odd ? 'It is odd: near the point the graph looks like a cubic and passes through.' : 'It is even: near the point the graph looks like a parabola with a flatter bottom.'), (k, odd) => 'Birinchi noldan farqli hosila raqami ' + k + '. ' + (odd ? 'U toq: nuqta yaqinida grafik kubik parabolaga o‘xshaydi va kesib o‘tadi.' : 'U juft: nuqta yaqinida grafik parabolaga o‘xshaydi, faqat tubi yassiroq.')],
    segOut: [(x) => 'Точки вне отрезка (' + x + ') дальше не нужны, какими бы большими ни были значения в них.', (x) => 'The points outside the segment (' + x + ') are not needed any more, however large the values there are.', (x) => 'Kesmadan tashqaridagi nuqtalar (' + x + ') endi kerak emas, ulardagi qiymatlar qanchalik katta bo‘lmasin.'],
    segV: [(n) => 'Проверено точек: ' + n + '. По теореме Вейерштрасса победители — среди них.', (n) => 'Points checked: ' + n + '. By the Weierstrass theorem the winners are among them.', (n) => 'Tekshirilgan nuqtalar: ' + n + '. Veyershtrass teoremasiga ko‘ra g‘oliblar ular orasida.'],
    segEnd: ['Один из ответов стоит на конце отрезка, хотя производная там не ноль. Поэтому концы проверяют всегда.', 'One of the answers is at an end of the segment although the derivative there is not zero. That is why the ends are always checked.', 'Javoblardan biri kesma uchida, u yerda hosila nol bo‘lmasa ham. Shuning uchun uchlar doim tekshiriladi.'],
    segIn: ['Оба ответа внутри отрезка, но без проверки концов это было бы только догадкой.', 'Both answers are inside the segment, but without checking the ends it would have been only a guess.', 'Ikkala javob kesma ichida, lekin uchlarni tekshirmasdan bu faqat taxmin bo‘lardi.'],
    lv: ['Эти значения функция принимает на самом деле. Осталось узнать, не уходит ли она дальше у краёв.', 'The function really takes these values. It remains to see whether it goes further near the borders.', 'Funksiya bu qiymatlarni haqiqatan qabul qiladi. Chetlarda undan nariga ketmasligini bilish qoldi.'],
    le: ['Предел показывает, к чему функция подходит, но сама точка в множество не входит.', 'The limit shows what the function comes close to, but the point itself is not in the set.', 'Limit funksiya nimaga yaqinlashishini ko‘rsatadi, lekin nuqtaning o‘zi to‘plamga kirmaydi.'],
    lgB: ['Обе границы достигаются: у функции есть и наибольшее, и наименьшее значение.', 'Both bounds are attained: the function has both a greatest and a smallest value.', 'Ikkala chegaraga erishiladi: funksiyaning ham eng katta, ham eng kichik qiymati bor.'],
    lgM: ['Наибольшее значение есть, а наименьшего нет: к нижней границе функция только приближается или уходит вниз без предела.', 'There is a greatest value but no smallest one: the function only approaches the lower bound or goes down without limit.', 'Eng katta qiymat bor, eng kichigi yo‘q: funksiya quyi chegaraga faqat yaqinlashadi yoki cheksiz pastga ketadi.'],
    lgm: ['Наименьшее значение есть, а наибольшего нет: к верхней границе функция только приближается или растёт без предела.', 'There is a smallest value but no greatest one: the function only approaches the upper bound or grows without limit.', 'Eng kichik qiymat bor, eng kattasi yo‘q: funksiya yuqori chegaraga faqat yaqinlashadi yoki cheksiz o‘sadi.'],
    lg0: ['Ни наибольшего, ни наименьшего значения нет, хотя границы найдены.', 'There is neither a greatest nor a smallest value although the bounds are found.', 'Chegaralar topilgan bo‘lsa ham, na eng katta, na eng kichik qiymat bor.'],
    pd: ['Буквы ведут себя как числа: наклон в каждой точке зависит от них линейно.', 'The letters behave as numbers: the slope at every point depends on them linearly.', 'Harflar sonlar kabi: har bir nuqtadagi qiyalik ularga chiziqli bog‘liq.'],
    pq: [(s) => 'Правые части: ' + s + '.', (s) => 'The right-hand sides: ' + s + '.', (s) => 'O‘ng tomonlar: ' + s + '.'],
    pa: [(f) => 'Получилась функция ' + f + '.', (f) => 'The function is ' + f + '.', (f) => 'Hosil bo‘lgan funksiya: ' + f + '.'],
    pt: ['Проверка обязательна: при других числах в этой же точке мог оказаться перегиб.', 'The check is compulsory: with other numbers there could have been an inflection at the same point.', 'Tekshirish majburiy: boshqa sonlarda shu nuqtada egilish nuqtasi chiqishi mumkin edi.'],
    om: ['Теперь вопрос задачи — это вопрос о вершине графика одной функции.', 'Now the question of the problem is a question about the top or the bottom of one graph.', 'Endi masala savoli — bitta funksiya grafigining eng baland yoki eng past nuqtasi haqida.'],
    oo: ['У границ области размеры вырождаются, поэтому лучший вариант ищем внутри.', 'At the borders of the domain the sizes degenerate, so the best option is sought inside.', 'Soha chegaralarida o‘lchamlar buziladi, shuning uchun eng yaxshi variantni ichkaridan qidiramiz.'],
    oc: ['Здесь выигрыш от увеличения одного размера в точности равен проигрышу от уменьшения другого.', 'Here the gain from increasing one size exactly equals the loss from decreasing the other.', 'Bu yerda bir o‘lchamni oshirishdan foyda ikkinchisini kamaytirishdan zararga aynan teng.'],
    ot: ['Если внутри области критическая точка одна и это экстремум, она же даёт и глобальный ответ.', 'If there is only one critical point inside the domain and it is an extremum, it also gives the global answer.', 'Soha ichida kritik nuqta bitta va u ekstremum bo‘lsa, global javobni ham o‘sha beradi.'],
    ot2: ['Критических точек несколько: подходит та, чей тип отвечает на вопрос задачи.', 'There are several critical points: the one whose type answers the question is suitable.', 'Kritik nuqtalar bir nechta: turi masala savoliga javob beradigani mos keladi.'],
    og: ['Проверка: сдвиньте $x$ немного в любую сторону — и $Q$ станет хуже.', 'A check: shift $x$ a little either way and $Q$ gets worse.', 'Tekshirish: $x$ ni istalgan tomonga biroz siljiting — $Q$ yomonlashadi.'],
    td: [R`Вместе эти две функции — градиент. В критической точке он равен нулю.`, R`Together these two functions make the gradient. At a critical point it is zero.`, R`Bu ikki funksiya birga — gradiyent. Kritik nuqtada u nolga teng.`],
    tc: [(n) => 'Точек, где касательная плоскость горизонтальна: ' + n + '.', (n) => 'Points where the tangent plane is horizontal: ' + n + '.', (n) => 'Urinma tekislik gorizontal bo‘lgan nuqtalar: ' + n + '.'],
    th: [R`Из этих чисел складывается матрица Гессе $\begin{pmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{pmatrix}$.`, R`These numbers make the Hessian matrix $\begin{pmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{pmatrix}$.`, R`Bu sonlardan Gesse matritsasi tuziladi: $\begin{pmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{pmatrix}$.`],
    tpS: ['Вдоль одного направления поверхность поднимается, вдоль другого опускается — как перевал между двумя горами.', 'Along one direction the surface goes up, along another it goes down, like a pass between two mountains.', 'Bir yo‘nalishda sirt ko‘tariladi, boshqasida tushadi — ikki tog‘ orasidagi dovon kabi.'],
    tpM: ['Во все стороны от точки поверхность опускается: это вершина.', 'The surface goes down in every direction from the point: it is a peak.', 'Nuqtadan har tomonga sirt pasayadi: bu cho‘qqi.'],
    tpm: ['Во все стороны от точки поверхность поднимается: это дно.', 'The surface goes up in every direction from the point: it is a bottom.', 'Nuqtadan har tomonga sirt ko‘tariladi: bu tub.'],
    tv: ['Эти экстремумы локальные: далеко от точки поверхность может уходить и выше, и ниже.', 'These extrema are local: far from the point the surface may go both higher and lower.', 'Bu ekstremumlar lokal: nuqtadan uzoqda sirt yanada balandga ham, pastga ham ketishi mumkin.'],
    ld: [R`Градиент $\nabla f$ показывает, куда растёт функция, а $\nabla g$ перпендикулярен линии условия.`, R`The gradient $\nabla f$ shows where the function grows, and $\nabla g$ is perpendicular to the constraint line.`, R`$\nabla f$ gradiyent funksiya qayerga o‘sishini ko‘rsatadi, $\nabla g$ esa shart chizig‘iga perpendikulyar.`],
    lc: ['В этих точках линия условия касается линии уровня. В любой другой точке линии можно сдвинуться и улучшить значение.', 'At these points the constraint line touches a level line. At any other point of the line you can move and improve the value.', 'Bu nuqtalarda shart chizig‘i sath chizig‘iga urinadi. Chiziqning boshqa har qanday nuqtasida siljib, qiymatni yaxshilash mumkin.'],
    ll: [(l) => R`Если увеличить $c$ на маленькое $\Delta c$, значение в первой точке изменится примерно на $` + l + R`\,\Delta c$.`, (l) => R`If $c$ is increased by a small $\Delta c$, the value at the first point changes by about $` + l + R`\,\Delta c$.`, (l) => R`$c$ ni kichik $\Delta c$ ga oshirsak, birinchi nuqtadagi qiymat taxminan $` + l + R`\,\Delta c$ ga o‘zgaradi.`],
    lgC: ['Линия условия замкнута, поэтому есть и максимум, и минимум.', 'The constraint line is closed, so there are both a maximum and a minimum.', 'Shart chizig‘i yopiq, shuning uchun maksimum ham, minimum ham bor.'],
    lgO: ['Линия условия уходит в бесконечность, и далеко на ней есть значения за пределами всех найденных. Поэтому одного из двух ответов не существует.', 'The constraint line goes to infinity, and far along it there are values beyond all those found. That is why one of the two answers does not exist.', 'Shart chizig‘i cheksizlikka ketadi va uning uzoqlarida barcha topilganlardan nariroq qiymatlar bor. Shuning uchun ikki javobdan biri mavjud emas.'],
  });
  const joinT = (a) => a.join(', ');
  function explain(p, st, lang) {
    const L = EX[lang] || EX.ru;
    const D = E.dataOf(p);
    const M = D.lm;
    const G = M.plan || M.G;
    const t = st.type;
    const n$ = (v) => m$(nt(v, lang));
    const step = D.steps.find((s) => s.key === st.key) || st;
    if (t === 'g.t') { const c = (k) => M.pts.filter((q) => q.kind === k).length; return L.gt(c('max'), c('min')); }
    if (t === 'g.l') { const lo = M.pts.filter((q) => q.kind === 'min').sort((a, b) => b.y - a.y)[0]; const hi = M.pts.filter((q) => q.kind === 'max').sort((a, b) => a.y - b.y)[0]; return lo && hi && lo.y > hi.y ? L.gLow(m$('f(' + nt(lo.x, lang) + ') = ' + nt(lo.y, lang)), m$('f(' + nt(hi.x, lang) + ') = ' + nt(hi.y, lang))) : L.gl; }
    if (t === 'g.g') return L.gg([G.M.at.length, G.m.at.length]);
    if (t === 'g.w') return G.M.w === 'in' && G.m.w === 'in' ? L.wIn : L.wEnd;
    if (t === 'd') return M.pts.length ? L.d : L.dn;
    if (t === 'c') { const q = (M.poles || []).filter((x) => x > M.win[0] && x < M.win[1] && [-1e-3, 1e-3].every((h) => Number.isFinite(X.evaluate(M.f, { x: x + h })))); return !M.pts.length ? L.dn : q.length ? L.cp(joinT(q.map((x) => m$('x = ' + nt(x, lang))))) : L.c(M.pts.length); }
    if (t === 's') return L.s;
    if (t === 't') { const q = M.pts.filter((z) => z.kind === 'none'); const a = q.find((z) => z.d0) || q[0]; return a ? (a.d0 ? L.tn : L.tw)(m$('x = ' + nt(a.x, lang))) : L.t; }
    if (t === 'v') return M.box ? (p.kind === 'two' ? L.tv : '') : (() => { const a = M.pts.filter((q) => q.kind === 'max'); const b = M.pts.filter((q) => q.kind === 'min'); return a.length && b.length ? (M.poles.length && Math.min(...b.map((q) => q.y)) > Math.max(...a.map((q) => q.y)) ? L.vp : L.v) : ''; })();
    if (t === 'k.c') return M.pts.some((q) => !q.d0) ? L.kc : '';
    if (t === 'k.k') { const q = M.pts.find((z) => z.x === step.x); return !Number.isFinite(q.kl) || !Number.isFinite(q.kr) ? L.kkI : L.kkN(n$(q.kl), n$(q.kr)); }
    if (t === '2.d') return L.dd;
    if (t === '2.e') return G.q.some((q) => q.w === 'silent') ? L.e2s : L.e2;
    if (t === '2.n') return L.n(m$(String(step.n)), step.n % 2 === 1);
    if (t === 'seg.c') return L.segOut(joinT(G.out.map((q) => n$(q.x))));
    if (t === 'seg.v') return L.segV(G.cand.length);
    if (t === 'seg.g') return [G.sup, G.inf].some((q) => q.at.some((x) => x === G.a || x === G.b)) ? L.segEnd : L.segIn;
    if (t === 'line.v') return L.lv;
    if (t === 'line.e') return L.le;
    if (t === 'line.g') return G.sup.has ? (G.inf.has ? L.lgB : L.lgM) : G.inf.has ? L.lgm : L.lg0;
    if (t === 'par.d') return L.pd;
    if (t === 'par.q') return L.pq(G.eqs.map((q, i) => m$('f' + (q.t === 'd' ? "'" : '') + '(' + nt(q.x, lang) + ') = ' + nt(q.rhs, lang))).join(', '));
    if (t === 'par.a') return L.pa(m$('f(x) = ' + tx(G.F, lang)));
    if (t === 'par.t') return L.pt;
    if (t === 'opt.m') return L.om;
    if (t === 'opt.o') return L.oo;
    if (t === 'opt.c') return L.oc;
    if (t === 'opt.t') return G.inside.length > 1 ? L.ot2 : L.ot;
    if (t === 'opt.g') return L.og;
    if (t === 'two.d') return L.td;
    if (t === 'two.c') return L.tc(M.pts.length);
    if (t === 'two.h') return L.th;
    if (t === 'two.p') return { saddle: L.tpS, max: L.tpM, min: L.tpm }[M.pts[step.i].kind];
    if (t === 'lag.d') return L.ld;
    if (t === 'lag.c') return L.lc;
    if (t === 'lag.l') return L.ll(nt(M.pts[0].l, lang));
    if (t === 'lag.g') return G.M !== null && G.m !== null ? L.lgC : L.lgO;
    return '';
  }

  /* ------------------------------------ итог ------------------------------------ */
  const SUM = split({ what: ['величина', 'quantity', 'kattalik'], val: ['значение', 'value', 'qiymat'] });
  const SKIP = /^(s\d|[lr]\d|c\d|e\d|A\d|B\d|C\d|w[Mm]|lo|hi)$/;
  function summary(p, lang) {
    const D = E.dataOf(p);
    const ok = (p.st && p.st.ok) || {};
    const L = SUM[lang] || SUM.ru;
    const rows = [];
    D.steps.forEach((s) => {
      if (!ok[s.key]) return;
      s.fields.forEach((f) => { if (!SKIP.test(f.name)) rows.push([m$(f.lhs), m$(f.type === 'num' ? nt(f.value, lang) : f.show)]); });
    });
    return { head: [L.what, L.val], rows };
  }

  const STR = split({
    title: ['Экстремумы', 'Extrema', 'Ekstremumlar'],
    summary: ['Тренажёр: максимум и минимум вручную — локальные и глобальные экстремумы на графике и по формуле, критические точки, вторая производная, отрезок и прямая, параметры, оптимизация, седло и условный экстремум; задачи от ИИ и встроенный набор.', 'Practice: maxima and minima by hand — local and global extrema on a graph and from a formula, critical points, the second derivative, a segment and the line, parameters, optimisation, saddles and constrained extrema; problems from AI and a built-in set.', 'Mashq: maksimum va minimum qo‘lda — grafikda va formula bo‘yicha lokal va global ekstremumlar, kritik nuqtalar, ikkinchi hosila, kesma va to‘g‘ri chiziq, parametrlar, optimallashtirish, egar va shartli ekstremum; AI masalalari va tayyor to‘plam.'],
    levels: [
      [{ name: 'Простой', desc: 'Парабола и кубическая функция, один холм и одна низина, отрезок с одной критической точкой, прямоугольник с заданным периметром.' }, { name: 'Средний', desc: 'Точка без экстремума, дробь, экспонента, модуль, корни вне отрезка, предел у границы, два параметра, седло.' }, { name: 'Сложный', desc: 'Остриё, старшие производные, граница, которая не достигается, объёмы и стоимость, несколько точек на поверхности, окружность и эллипс.' }],
      [{ name: 'Easy', desc: 'A parabola and a cubic, one hill and one valley, a segment with one critical point, a rectangle with a given perimeter.' }, { name: 'Medium', desc: 'A point without an extremum, a fraction, an exponential, an absolute value, roots outside the segment, a limit at the border, two parameters, a saddle.' }, { name: 'Hard', desc: 'A cusp, higher derivatives, a bound that is not attained, volumes and costs, several points on a surface, a circle and an ellipse.' }],
      [{ name: 'Oson', desc: 'Parabola va kubik funksiya, bitta tepalik va bitta pastlik, bitta kritik nuqtali kesma, perimetri berilgan to‘rtburchak.' }, { name: 'O‘rta', desc: 'Ekstremumsiz nuqta, kasr, eksponenta, modul, kesmadan tashqaridagi ildizlar, chegaradagi limit, ikki parametr, egar.' }, { name: 'Qiyin', desc: 'O‘tkir uch, yuqori hosilalar, erishilmaydigan chegara, hajm va narx, sirtdagi bir necha nuqta, aylana va ellips.' }],
    ],
    modesHint: [
      { guided: 'каждый шаг отдельно: знаки на промежутках, наклоны, вторые производные в точке', free: 'только главное: производная, критические точки, тип и значения' },
      { guided: 'every step separately: the signs on the intervals, the slopes, the second derivatives at a point', free: 'only the main things: the derivative, the critical points, the types and the values' },
      { guided: 'har bir qadam alohida: oraliqlardagi ishoralar, qiyaliklar, nuqtadagi ikkinchi hosilalar', free: 'faqat asosiysi: hosila, kritik nuqtalar, turi va qiymatlar' },
    ],
  });
  LG.forEach((l) => { STR[l].kinds = KIND[l]; STR[l].kindsDesc = KDESC[l]; STR[l].lm = { t: T3[l] }; });

  Object.assign(T0, {
    HOW, KIND, KDESC, statement, howto, explain, summary, ix, sep,
    tables: { STR, INTRO, HINT, WRONG: T0.WRONG, NUDGE: T0.NUDGE, FHELP: T0.FHELP, CAT_OF: T0.CAT_OF, CAT_TEXT: T0.CAT_TEXT },
  });
})(typeof window !== 'undefined' ? window : globalThis);
