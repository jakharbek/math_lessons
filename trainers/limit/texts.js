/* =====================================================================================
 * Тренажёр «Предел»: условие задачи, памятка, смысл шага из чисел задачи, таблица итога и названия — на трёх языках.
 * Подключается после steptext.js и help.js, до limittr.js. Строка таблицы — тройка [ru, en, uz]; TeX — только в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.limit;
  const X = MC.expr;
  const T0 = MC.limitTexts;
  const S = MC.limSeries;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const { S: STEP, split } = T0;
  const ix = (lang) => Math.max(0, LG.indexOf(lang));
  const m$ = (s) => '$' + s + '$';
  const DEC = (l) => (l === 'en' ? '.' : ',');
  const sep = (l) => (l === 'en' ? R`,\ ` : R`;\ `);

  /* ------------------------------------ названия ------------------------------------ */
  const KIND = split({
    look: ['Приблизиться числами', 'Coming closer with numbers', 'Sonlar bilan yaqinlashish'],
    algebra: ['Неопределённость 0/0', 'The form 0/0', '0/0 aniqmasligi'],
    sides: ['Две стороны и разрывы', 'Two sides and discontinuities', 'Ikki tomon va uzilishlar'],
    infty: ['На бесконечности', 'At infinity', 'Cheksizlikda'],
    trig: ['Замечательные пределы', 'Remarkable limits', 'Ajoyib limitlar'],
    expo: ['Число e и вид 1^∞', 'The number e and 1^∞', 'e soni va 1^∞'],
    lhop: ['Правило Лопиталя', 'L’Hôpital’s rule', 'Lopital qoidasi'],
    eps: ['Определение: ε и δ', 'The definition: ε and δ', 'Ta’rif: ε va δ'],
    seq: ['Последовательности', 'Sequences', 'Ketma-ketliklar'],
    dq: ['Производная как предел', 'The derivative as a limit', 'Hosila limit sifatida'],
    path: ['Две переменные: пути', 'Two variables: paths', 'Ikki o‘zgaruvchi: yo‘llar'],
    squeeze: ['Зажатая функция', 'The squeezed function', 'Siqilgan funksiya'],
  });
  const KDESC = split({
    look: ['Таблицы слева и справа, односторонние пределы и вывод: есть ли общий предел.', 'Tables from the left and from the right, one-sided limits and the conclusion: is there a common limit.', 'Chap va o‘ng jadvallar, bir tomonlama limitlar va xulosa: umumiy limit bormi.'],
    algebra: ['Разложить на множители или умножить на сопряжённое, сократить и подставить точку.', 'Factor or multiply by the conjugate, cancel and substitute the point.', 'Ko‘paytuvchilarga ajratish yoki qo‘shmasiga ko‘paytirish, qisqartirish va nuqtani qo‘yish.'],
    sides: ['Кусочная функция: пределы с двух сторон, тип разрыва или буква k, при которой разрыва нет.', 'A piecewise function: limits on both sides, the type of the discontinuity or the letter k that removes it.', 'Bo‘lakli funksiya: ikki tomon limitlari, uzilish turi yoki uzilishni yo‘qotadigan k harfi.'],
    infty: ['Старшие члены дробей и корней, ловушка со знаком при x → −∞ и разность двух бесконечностей.', 'The leading terms of fractions and roots, the sign trap for x → −∞ and the difference of two infinities.', 'Kasr va ildizlarning bosh hadlari, x → −∞ dagi ishora tuzog‘i va ikki cheksizlik ayirmasi.'],
    trig: ['Синус, косинус, логарифм и экспонента около нуля: каждый множитель заменяется степенью x.', 'The sine, the cosine, the logarithm and the exponential near zero: every factor is replaced with a power of x.', 'Nol yaqinida sinus, kosinus, logarifm va eksponenta: har bir ko‘paytuvchi x darajasiga almashtiriladi.'],
    expo: ['Почему единица в бесконечной степени — не единица: предел сводится к e в степени c.', 'Why one to the power of infinity is not one: the limit comes down to e to the power c.', 'Nega birning cheksiz darajasi bir emas: limit e ning c darajasiga keladi.'],
    lhop: ['Производные верха и низа, проверка условия перед каждым шагом и ловушка, где правило неприменимо.', 'The derivatives of the top and the bottom, checking the condition before every round and a trap where the rule does not apply.', 'Surat va maxraj hosilalari, har qadam oldidan shartni tekshirish va qoida ishlamaydigan tuzoq.'],
    eps: ['Строгое определение руками: по заданному ε найти δ, а затем самую большую из возможных.', 'The rigorous definition by hand: find δ for a given ε and then the largest possible one.', 'Qat’iy ta’rif qo‘lda: berilgan ε uchun δ ni, keyin mumkin bo‘lgan eng kattasini topish.'],
    seq: ['Члены, предел, номер N, начиная с которого всё близко, и две подпоследовательности.', 'The terms, the limit, the number N from which everything is close, and two subsequences.', 'Hadlar, limit, hammasi yaqin bo‘ladigan N raqam va ikki qism ketma-ketlik.'],
    dq: ['Разностное отношение, секущие в числах, их предел — наклон касательной — и сама касательная.', 'The difference quotient, secants in numbers, their limit — the slope of the tangent — and the tangent itself.', 'Ayirmali nisbat, sonlardagi kesuvchilar, ularning limiti — urinma qiyaligi — va urinmaning o‘zi.'],
    path: ['К точке плоскости ведёт много дорог: разные ответы на двух путях доказывают, что предела нет.', 'Many roads lead to a point of the plane: different answers along two paths prove that there is no limit.', 'Tekislik nuqtasiga ko‘p yo‘l boradi: ikki yo‘ldagi har xil javob limit yo‘qligini isbotlaydi.'],
    squeeze: ['Колеблющийся множитель зажимают между двумя простыми функциями с одним пределом.', 'An oscillating factor is squeezed between two simple functions with the same limit.', 'Tebranuvchi ko‘paytuvchi limiti bir xil ikki oddiy funksiya orasida siqiladi.'],
  });
  const T3 = {};
  LG.forEach((l, i) => { T3[l] = {}; });
  const INTRO = { ru: {}, en: {}, uz: {} };
  const HINT = { ru: {}, en: {}, uz: {} };
  Object.keys(STEP).forEach((k) => LG.forEach((l, i) => { T3[l][k] = STEP[k][0][i]; INTRO[l][k] = STEP[k][1][i]; HINT[l][k] = STEP[k][2][i]; }));

  /* ------------------------------------ условие ------------------------------------ */
  const ast = (s, v) => X.compile(s, v || ['x']).ast;
  const tx = (a, l) => X.toTeX(a, DEC(l));
  const nt = (v, l) => E.limTex({ kind: 'num', v }, l);
  const C = split({
    pick: ['Найдите предел', 'Find the limit', 'Limitni toping'],
    look: ['Заполните таблицы слева и справа от точки и назовите предел.', 'Fill in the tables to the left and to the right of the point and name the limit.', 'Nuqtadan chap va o‘ng jadvallarni to‘ldiring va limitni ayting.'],
    algebra: ['Преобразуйте дробь и найдите предел.', 'Transform the fraction and find the limit.', 'Kasr shaklini o‘zgartirib, limitni toping.'],
    sides: ['Найдите пределы слева и справа и определите тип точки.', 'Find the left and the right limits and determine the type of the point.', 'Chap va o‘ng limitlarni toping va nuqta turini aniqlang.'],
    sidesK: ['Найдите число k, при котором функция непрерывна.', 'Find the number k for which the function is continuous.', 'Funksiya uzluksiz bo‘ladigan k sonini toping.'],
    infty: ['Найдите главные члены и предел.', 'Find the leading terms and the limit.', 'Bosh hadlar va limitni toping.'],
    trig: ['Замените каждый множитель эквивалентной степенью и найдите предел.', 'Replace every factor with an equivalent power and find the limit.', 'Har bir ko‘paytuvchini ekvivalent darajaga almashtirib, limitni toping.'],
    expo: ['Приведите к числу e и найдите предел.', 'Reduce to the number e and find the limit.', 'e soniga keltiring va limitni toping.'],
    lhop: ['Проверьте вид выражения и, если можно, примените правило Лопиталя.', 'Check the form of the expression and, if possible, apply L’Hôpital’s rule.', 'Ifoda ko‘rinishini tekshiring va mumkin bo‘lsa, Lopital qoidasini qo‘llang.'],
    eps: ['Найдите предел L, затем δ для этого ε и самую большую подходящую δ.', 'Find the limit L, then a δ for this ε and the largest suitable δ.', 'L limitni, keyin shu ε uchun δ ni va eng katta mos δ ni toping.'],
    seq: ['Найдите предел последовательности и номер N для этого ε.', 'Find the limit of the sequence and the number N for this ε.', 'Ketma-ketlik limitini va shu ε uchun N raqamini toping.'],
    seq0: ['Выясните, есть ли у последовательности предел.', 'Find out whether the sequence has a limit.', 'Ketma-ketlikning limiti bor-yo‘qligini aniqlang.'],
    dq: ['Найдите производную в точке по определению и уравнение касательной.', 'Find the derivative at the point from the definition and the equation of the tangent.', 'Nuqtadagi hosilani ta’rif bo‘yicha va urinma tenglamasini toping.'],
    path: ['Пройдите к точке по каждому пути и решите, есть ли предел.', 'Go to the point along every path and decide whether the limit exists.', 'Nuqtaga har bir yo‘ldan boring va limit bor-yo‘qligini hal qiling.'],
    squeeze: ['Зажмите функцию между двумя простыми и найдите предел.', 'Squeeze the function between two simple ones and find the limit.', 'Funksiyani ikki oddiy funksiya orasiga siqib, limitni toping.'],
    point: ['Точка', 'The point', 'Nuqta'], steps: ['Шаги', 'The shifts', 'Siljishlar'], paths: ['Пути', 'The paths', 'Yo‘llar'], undef: [R`\text{не определена}`, R`\text{undefined}`, R`\text{aniqlanmagan}`],
    rad: ['Углы — в радианах.', 'Angles are in radians.', 'Burchaklar — radianda.'], given: ['Дано', 'Given', 'Berilgan'],
    band: [(e) => 'Нужно, чтобы при $|x - a| < \\delta$, $x \\ne a$, выполнялось $|f(x) - L| < ' + e + '$.', (e) => 'We need $|f(x) - L| < ' + e + '$ whenever $|x - a| < \\delta$, $x \\ne a$.', (e) => '$|x - a| < \\delta$, $x \\ne a$ bo‘lganda $|f(x) - L| < ' + e + '$ bajarilishi kerak.'],
    none: ['Если предела нет, напишите «нет».', 'If there is no limit, write “none”.', 'Limit bo‘lmasa, «yo‘q» deb yozing.'],
    path2: ['При $t \\to 0$ каждый путь приходит в точку $(0; 0)$.', 'As $t \\to 0$ every path comes to the point $(0, 0)$.', '$t \\to 0$ da har bir yo‘l $(0; 0)$ nuqtaga keladi.'],
    parts: ['Обозначим $P(x)$ — числитель, $Q(x)$ — знаменатель.', 'Let $P(x)$ be the numerator and $Q(x)$ the denominator.', '$P(x)$ — surat, $Q(x)$ — maxraj deb belgilaymiz.'],
    lead: ['Главные члены: $P(x) \\sim A\\,x^{p}$, $Q(x) \\sim B\\,x^{q}$.', 'The leading terms: $P(x) \\sim A\\,x^{p}$, $Q(x) \\sim B\\,x^{q}$.', 'Bosh hadlar: $P(x) \\sim A\\,x^{p}$, $Q(x) \\sim B\\,x^{q}$.'],
    conjN: ['После умножения на сопряжённое $P(x)$ — разность квадратов, $Q(x)$ — сопряжённое выражение.', 'After multiplying by the conjugate $P(x)$ is the difference of squares and $Q(x)$ is the conjugate.', 'Qo‘shmasiga ko‘paytirgandan keyin $P(x)$ — kvadratlar ayirmasi, $Q(x)$ — qo‘shma ifoda.'],
    uvN: ['Основание — $1 + u(x)$, показатель — $v(x)$.', 'The base is $1 + u(x)$ and the exponent is $v(x)$.', 'Asos — $1 + u(x)$, daraja — $v(x)$.'],
  });
  const trigIn = (a) => !!a && ((a.t === 'fn' && /^(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|arccot)$/.test(a.f)) || trigIn(a.a) || trigIn(a.b));
  /** Кусочная функция TeX. */
  function pieceTex(s, l) {
    const v = ['x', 'k'];
    const a = nt(S.at(s.a).v, l);
    const c = s.c == null || s.c === '' ? null : tx(ast(s.c, []), l);
    const kk = X.varsOf(ast(s.l, v)).has('k') || X.varsOf(ast(s.r, v)).has('k');
    const rows = [tx(ast(s.l, v), l) + ', & x < ' + a, tx(ast(s.r, v), l) + ', & x ' + (kk ? R`\ge ` : '> ') + a];
    if (!kk && c !== null) rows.splice(1, 0, c + ', & x = ' + a);
    return R`f(x) = \begin{cases}` + rows.join(R` \\ `) + R`\end{cases}`;
  }
  function limitTex(p, l) {
    const s = p[p.kind];
    if (p.kind === 'trig') return R`\lim_{x \to 0} ` + tx(ast(s.f), l);
    if (p.kind === 'seq') return 'a_n = ' + tx(ast(s.f, ['n']), l);
    const pt = S.at(s.a);
    const f = p.kind === 'expo' ? R`\left(` + tx(ast(s.base), l) + R`\right)^{` + tx(ast(s.pow), l) + '}' : p.kind === 'squeeze' ? tx(E.planSq(s).f, l) : tx(ast(s.f), l);
    const n = X.compile(s.f || 'x', ['x']).ast;
    return E.limArrow(pt) + ' ' + (n.t === 'add' || n.t === 'sub' ? R`\left(` + f + R`\right)` : f);
  }
  function statement(p, lang) {
    const L = C[lang] || C.ru;
    const l = lang;
    const s = p[p.kind];
    const k = p.kind;
    const deg = (a) => (trigIn(a) ? L.rad : null);
    const o = (formula, task, extra, short) => ({ formula, short: short || formula, task, extra: extra.filter(Boolean) });
    if (k === 'look') return o(limitTex(p, l), L.look, [L.steps + ': ' + E.HS.map((h, i) => m$('h_{' + (i + 1) + '} = ' + E.dec(h, l))).join(', ') + '.', deg(ast(s.f)), L.none]);
    if (k === 'algebra') return o(limitTex(p, l), L.algebra, [L.parts]);
    if (k === 'sides') {
      const G = E.planSides(s);
      return o(pieceTex(s, l), G.inK ? L.sidesK : L.sides, [L.point + ' ' + m$('a = ' + nt(G.a, l)) + (G.inK || G.c !== null ? '.' : ', ' + m$('f(a)') + ' ' + m$(L.undef) + '.'), G.inK ? null : L.none]);
    }
    if (k === 'infty') { const f = ast(s.f); return o(limitTex(p, l), L.infty, [S.peel(f).t === 'div' ? L.parts : L.conjN, L.lead]); }
    if (k === 'trig') return o(limitTex(p, l), L.trig, [deg(ast(s.f)), L.none]);
    if (k === 'expo') return o(limitTex(p, l), L.expo, [L.uvN]);
    if (k === 'lhop') return o(limitTex(p, l), L.lhop, [L.parts, deg(ast(s.f)), L.none]);
    if (k === 'eps') return o('f(x) = ' + tx(ast(s.f), l), L.eps, [L.given + ': ' + m$('a = ' + nt(S.at(s.a).v, l)) + ', ' + m$(R`\varepsilon = ` + E.dec(s.eps, l)) + '. ' + L.band(R`\varepsilon`)]);
    if (k === 'seq') { const G = E.planSeq(s); return o(limitTex(p, l), G.L.kind === 'num' ? L.seq : L.seq0, [G.L.kind === 'num' ? L.given + ': ' + m$(R`\varepsilon = ` + E.dec(s.eps, l)) + '.' : L.none]); }
    if (k === 'dq') return o('f(x) = ' + tx(ast(s.f), l), L.dq, [L.point + ' ' + m$('a = ' + nt(S.at(s.a).v, l)) + '. ' + L.steps + ': ' + [0.1, 0.01, -0.01].map((h, i) => m$('h_{' + (i + 1) + '} = ' + E.dec(h, l))).join(', ') + '.']);
    if (k === 'path') { const G = E.planPath(s); return o('f(x' + (l === 'en' ? ', ' : '; ') + 'y) = ' + tx(ast(s.f, ['x', 'y']), l), L.path, [L.paths + ': ' + G.ps.map((q) => m$('(' + tx(q.x, l) + sep(l) + tx(q.y, l) + ')')).join(', ') + '. ' + L.path2, L.none]); }
    return o(limitTex(p, l), L.squeeze, [deg(ast(s.g))]);
  }

  /* ------------------------------------ памятка ------------------------------------ */
  const H3 = (t, items) => ({ t, items });
  const HOW = {
    look: H3(['Как увидеть предел в числах', 'How to see a limit in numbers', 'Limitni sonlarda qanday ko‘rish mumkin'], [
      [R`Возьмите точки $a - h$ и $a + h$ при $h = 0{,}1;\ 0{,}01;\ 0{,}001$.`, R`Take the points $a - h$ and $a + h$ for $h = 0.1,\ 0.01,\ 0.001$.`, R`$h = 0{,}1;\ 0{,}01;\ 0{,}001$ uchun $a - h$ va $a + h$ nuqtalarni oling.`],
      ['Посмотрите, к чему идут числа с каждой стороны.', 'See where the numbers go on every side.', 'Har tomonda sonlar qayerga borishiga qarang.'],
      ['Стороны совпали — это предел. Разные — предела нет.', 'The sides coincide — this is the limit. They differ — there is no limit.', 'Tomonlar teng — bu limit. Har xil — limit yo‘q.'],
      ['Таблица подсказывает ответ, но не доказывает его.', 'A table suggests the answer but does not prove it.', 'Jadval javobni ko‘rsatadi, lekin isbotlamaydi.']]),
    algebra: H3(['Как раскрыть 0/0', 'How to resolve 0/0', '0/0 ni qanday ochish mumkin'], [
      [R`Убедитесь, что верх и низ равны нулю: значит, у них есть общий множитель $x - a$.`, R`Make sure that the top and the bottom are zero: then they have the common factor $x - a$.`, R`Surat va maxraj nol ekaniga ishonch hosil qiling: demak, ularning umumiy ko‘paytuvchisi $x - a$ bor.`],
      ['Многочлены разложите, корни уберите сопряжённым.', 'Factor the polynomials, remove the roots with the conjugate.', 'Ko‘phadlarni ko‘paytuvchilarga ajrating, ildizlarni qo‘shma bilan yo‘qoting.'],
      [R`Сократите: при $x \to a$ разность $x - a$ не равна нулю.`, R`Cancel: as $x \to a$ the difference $x - a$ is not zero.`, R`Qisqartiring: $x \to a$ da $x - a$ ayirma nolga teng emas.`],
      [R`Подставьте $a$ в то, что осталось.`, R`Substitute $a$ into what remains.`, R`Qolganiga $a$ ni qo‘ying.`]]),
    sides: H3(['Как проверить точку на разрыв', 'How to check a point for a discontinuity', 'Nuqtada uzilish borligini qanday tekshirish mumkin'], [
      ['Найдите предел слева по левой формуле, справа — по правой.', 'Find the left limit by the left formula and the right one by the right formula.', 'Chap limitni chap formula, o‘ng limitni o‘ng formula bo‘yicha toping.'],
      ['Сравните их между собой.', 'Compare them with each other.', 'Ularni o‘zaro solishtiring.'],
      [R`Если они равны, сравните предел со значением $f(a)$.`, R`If they are equal, compare the limit with the value $f(a)$.`, R`Teng bo‘lsa, limitni $f(a)$ qiymat bilan solishtiring.`],
      ['Непрерывность — это три равенства сразу: слева, справа и в самой точке.', 'Continuity means three equalities at once: on the left, on the right and at the point itself.', 'Uzluksizlik — bir vaqtda uch tenglik: chapda, o‘ngda va nuqtaning o‘zida.']]),
    infty: H3(['Как искать предел на бесконечности', 'How to find a limit at infinity', 'Cheksizlikda limit qanday topiladi'], [
      ['В сумме оставьте только самое быстрое слагаемое.', 'In a sum keep only the fastest term.', 'Yig‘indida faqat eng tez hadni qoldiring.'],
      [R`Помните: $\sqrt{x^2} = |x|$. При $x \to -\infty$ это $-x$.`, R`Remember: $\sqrt{x^2} = |x|$. For $x \to -\infty$ it is $-x$.`, R`Eslang: $\sqrt{x^2} = |x|$. $x \to -\infty$ da bu $-x$.`],
      ['Сравните степени верха и низа.', 'Compare the powers of the top and the bottom.', 'Surat va maxraj darajalarini solishtiring.'],
      [R`Разность $\infty - \infty$ сначала превратите в дробь.`, R`First turn a difference $\infty - \infty$ into a fraction.`, R`$\infty - \infty$ ayirmani avval kasrga aylantiring.`]]),
    trig: H3(['Эквивалентные вместо сложных функций', 'Equivalents instead of complicated functions', 'Murakkab funksiyalar o‘rniga ekvivalentlar'], [
      [R`$\sin u \sim u$, $\operatorname{tg} u \sim u$, $\operatorname{arcsin} u \sim u$, $\operatorname{arctg} u \sim u$.`, R`$\sin u \sim u$, $\tan u \sim u$, $\arcsin u \sim u$, $\arctan u \sim u$.`, R`$\sin u \sim u$, $\operatorname{tg} u \sim u$, $\operatorname{arcsin} u \sim u$, $\operatorname{arctg} u \sim u$.`],
      [R`$1 - \cos u \sim \tfrac{u^2}{2}$, $\sqrt{1 + u} - 1 \sim \tfrac{u}{2}$.`, R`$1 - \cos u \sim \tfrac{u^2}{2}$, $\sqrt{1 + u} - 1 \sim \tfrac{u}{2}$.`, R`$1 - \cos u \sim \tfrac{u^2}{2}$, $\sqrt{1 + u} - 1 \sim \tfrac{u}{2}$.`],
      [R`$e^{u} - 1 \sim u$, $\ln(1 + u) \sim u$.`, R`$e^{u} - 1 \sim u$, $\ln(1 + u) \sim u$.`, R`$e^{u} - 1 \sim u$, $\ln(1 + u) \sim u$.`],
      [R`Заменять можно только множители. В сумме главные члены могут сократиться: $\sin x - x$ — это не ноль.`, R`Only factors may be replaced. In a sum the leading terms may cancel: $\sin x - x$ is not zero.`, R`Faqat ko‘paytuvchilarni almashtirish mumkin. Yig‘indida bosh hadlar qisqarib ketishi mumkin: $\sin x - x$ — nol emas.`]]),
    expo: H3(['Как раскрыть 1^∞', 'How to resolve 1^∞', '1^∞ ni qanday ochish mumkin'], [
      ['Убедитесь: основание идёт к 1, показатель — к бесконечности.', 'Make sure that the base goes to 1 and the exponent to infinity.', 'Asos 1 ga, daraja cheksizlikka borishiga ishonch hosil qiling.'],
      [R`Выделите единицу: основание $= 1 + u(x)$.`, R`Split off the one: the base $= 1 + u(x)$.`, R`Birni ajrating: asos $= 1 + u(x)$.`],
      [R`Найдите $c = \lim u(x)\,v(x)$.`, R`Find $c = \lim u(x)\,v(x)$.`, R`$c = \lim u(x)\,v(x)$ ni toping.`],
      [R`Ответ: $e^{c}$.`, R`The answer: $e^{c}$.`, R`Javob: $e^{c}$.`]]),
    lhop: H3(['Правило Лопиталя без ошибок', 'L’Hôpital’s rule without mistakes', 'Lopital qoidasi xatosiz'], [
      [R`Проверьте вид: только $\tfrac00$ или $\tfrac{\infty}{\infty}$.`, R`Check the form: only $\tfrac00$ or $\tfrac{\infty}{\infty}$.`, R`Ko‘rinishni tekshiring: faqat $\tfrac00$ yoki $\tfrac{\infty}{\infty}$.`],
      ['Найдите производные верха и низа по отдельности.', 'Find the derivatives of the top and the bottom separately.', 'Surat va maxraj hosilalarini alohida toping.'],
      ['Упростите новую дробь и снова проверьте вид.', 'Simplify the new fraction and check the form again.', 'Yangi kasrni soddalashtiring va ko‘rinishni yana tekshiring.'],
      ['Неопределённости нет — остановитесь и подставьте точку.', 'No indeterminate form — stop and substitute the point.', 'Aniqmaslik yo‘q — to‘xtang va nuqtani qo‘ying.']]),
    eps: H3(['Игра в ε и δ', 'The game of ε and δ', 'ε va δ o‘yini'], [
      [R`Соперник называет точность $\varepsilon$. Вы отвечаете шириной окна $\delta$.`, R`The opponent names the accuracy $\varepsilon$. You reply with the width of the window $\delta$.`, R`Raqib $\varepsilon$ aniqlikni aytadi. Siz $\delta$ oyna kengligi bilan javob berasiz.`],
      [R`Запишите $f(x) - L = (x - a)\,g(x)$.`, R`Write $f(x) - L = (x - a)\,g(x)$.`, R`$f(x) - L = (x - a)\,g(x)$ ni yozing.`],
      [R`Ограничьте $|g(x)| \le M$, тогда $\delta = \varepsilon/M$ (и не больше 1 для параболы).`, R`Bound $|g(x)| \le M$, then $\delta = \varepsilon/M$ (and at most 1 for a parabola).`, R`$|g(x)| \le M$ ni toping, shunda $\delta = \varepsilon/M$ (parabola uchun 1 dan oshmaydi).`],
      ['Предел есть, если ответ найдётся на любую, даже самую маленькую ε.', 'The limit exists if there is a reply to every ε, however small.', 'Har qanday, hatto eng kichik ε ga ham javob topilsa, limit bor.']]),
    seq: H3(['Как работать с последовательностью', 'How to work with a sequence', 'Ketma-ketlik bilan qanday ishlash kerak'], [
      ['Посчитайте несколько членов: видно, куда они идут и прыгают ли.', 'Compute several terms: you see where they go and whether they jump.', 'Bir necha hadni hisoblang: ular qayerga borishi va sakrash-sakramasligi ko‘rinadi.'],
      ['Найдите предел: оставьте старшие степени n.', 'Find the limit: keep the highest powers of n.', 'Limitni toping: n ning eng yuqori darajalarini qoldiring.'],
      [R`Есть $(-1)^n$ — проверьте чётные и нечётные номера отдельно.`, R`If there is $(-1)^n$, check even and odd numbers separately.`, R`$(-1)^n$ bo‘lsa — juft va toq raqamlarni alohida tekshiring.`],
      [R`Решите $|a_n - L| < \varepsilon$ и возьмите первый подходящий номер.`, R`Solve $|a_n - L| < \varepsilon$ and take the first suitable number.`, R`$|a_n - L| < \varepsilon$ ni yeching va birinchi mos raqamni oling.`]]),
    dq: H3(['Производная по определению', 'The derivative from the definition', 'Ta’rif bo‘yicha hosila'], [
      [R`Запишите $f(a + h)$ и вычтите $f(a)$.`, R`Write $f(a + h)$ and subtract $f(a)$.`, R`$f(a + h)$ ni yozing va $f(a)$ ni ayiring.`],
      [R`Разделите на $h$ и сократите.`, R`Divide by $h$ and cancel.`, R`$h$ ga bo‘ling va qisqartiring.`],
      [R`Подставьте $h = 0$: это наклон касательной.`, R`Put $h = 0$: this is the slope of the tangent.`, R`$h = 0$ ni qo‘ying: bu urinma qiyaligi.`],
      [R`Касательная: $y = f'(a)\,x + b$, где $b = f(a) - f'(a)\,a$.`, R`The tangent: $y = f'(a)\,x + b$ with $b = f(a) - f'(a)\,a$.`, R`Urinma: $y = f'(a)\,x + b$, bu yerda $b = f(a) - f'(a)\,a$.`]]),
    path: H3(['Предел функции двух переменных', 'The limit of a function of two variables', 'Ikki o‘zgaruvchili funksiya limiti'], [
      ['Подставьте координаты пути: останется одна переменная.', 'Substitute the coordinates of the path: a single variable remains.', 'Yo‘l koordinatalarini qo‘ying: bitta o‘zgaruvchi qoladi.'],
      ['Сократите её степени и найдите обычный предел.', 'Cancel its powers and find an ordinary limit.', 'Uning darajalarini qisqartirib, oddiy limitni toping.'],
      ['Два разных ответа — предела нет.', 'Two different answers — there is no limit.', 'Ikki xil javob — limit yo‘q.'],
      ['Одинаковые ответы — только надежда: доказывают оценкой.', 'Equal answers are only a hope: the proof is an estimate.', 'Bir xil javoblar — faqat umid: isbot baho bilan bo‘ladi.']]),
    squeeze: H3(['Теорема о зажатой функции', 'The squeeze theorem', 'Siqilgan funksiya haqidagi teorema'], [
      ['Найдите колеблющийся множитель и его границы.', 'Find the oscillating factor and its bounds.', 'Tebranuvchi ko‘paytuvchini va uning chegaralarini toping.'],
      ['Умножьте границы на модуль второго множителя.', 'Multiply the bounds by the absolute value of the other factor.', 'Chegaralarni ikkinchi ko‘paytuvchi moduliga ko‘paytiring.'],
      ['Обе границы идут к одному числу — туда же идёт и функция.', 'Both bounds go to the same number — so does the function.', 'Ikkala chegara bitta songa boradi — funksiya ham o‘sha yoqqa.'],
      ['Эту теорему называют и теоремой о двух милиционерах.', 'It is also called the sandwich theorem.', 'Uni ikki mirshab teoremasi ham deyishadi.']]),
  };
  const HL = ['Урок', 'Lesson', 'Dars'];
  function howto(p, lang) {
    const i = ix(lang);
    const h = HOW[p.kind];
    const les = { dq: '2.2', eps: '2.2', path: '6.1' }[p.kind] || '2.2';
    return { title: h.t[i], items: h.items.map((x) => x[i]), lesson: les, anchor: null, link: HL[i] + ' ' + les };
  }

  /* ------------------------------------ смысл шага ------------------------------------ */
  const EX = split({
    formInd: ['Подстановка ничего не решила: один и тот же вид $#$ даёт и 0, и 5, и бесконечность. Нужно преобразование.', 'The substitution has decided nothing: the same form $#$ may give 0, 5 or infinity. A transformation is needed.', 'Qo‘yish hech narsani hal qilmadi: bir xil $#$ ko‘rinish 0 ham, 5 ham, cheksizlik ham berishi mumkin. Shakl o‘zgartirish kerak.'],
    formNum: ['Получилось обычное число: функция в точке ведёт себя спокойно.', 'An ordinary number came out: the function is calm at the point.', 'Oddiy son chiqdi: funksiya nuqtada o‘zini tinch tutadi.'],
    formInf: ['Число делится на ноль: рядом с точкой значения становятся огромными. Остаётся узнать знаки.', 'A number is divided by zero: near the point the values become huge. It remains to find the signs.', 'Son nolga bo‘linadi: nuqta yaqinida qiymatlar ulkan bo‘ladi. Ishoralarni aniqlash qoldi.'],
    nearInf: [(a, b, c) => 'Числа меняются так: ' + a + ', ' + b + ', ' + c + '. С каждым шагом они по модулю больше и ни у какого числа не останавливаются.', (a, b, c) => 'The numbers change like this: ' + a + ', ' + b + ', ' + c + '. With every step they are larger in absolute value and do not settle at any number.', (a, b, c) => 'Sonlar shunday o‘zgaradi: ' + a + ', ' + b + ', ' + c + '. Har qadamda ular modul bo‘yicha kattaroq va hech bir songa to‘xtamaydi.'],
    near: [(a, b, c) => 'Числа меняются так: ' + a + ', ' + b + ', ' + c + '. Шаг уменьшается в десять раз — смотрите, какие цифры перестают меняться.', (a, b, c) => 'The numbers change like this: ' + a + ', ' + b + ', ' + c + '. The step becomes ten times smaller — watch which digits stop changing.', (a, b, c) => 'Sonlar shunday o‘zgaradi: ' + a + ', ' + b + ', ' + c + '. Qadam o‘n barobar kichrayadi — qaysi raqamlar o‘zgarmay qolishiga qarang.'],
    both: [(L) => 'Обе стороны идут к ' + L + ', поэтому это и есть предел. Сама точка в решении не участвовала.', (L) => 'Both sides go to ' + L + ', so this is the limit. The point itself took no part in the solution.', (L) => 'Ikkala tomon ' + L + ' ga boradi, demak bu limit. Nuqtaning o‘zi yechimda qatnashmadi.'],
    split: [(a, b) => 'Слева ' + a + ', справа ' + b + ': стороны не договорились, и общего предела нет.', (a, b) => a + ' on the left and ' + b + ' on the right: the sides disagree and there is no common limit.', (a, b) => 'Chapda ' + a + ', o‘ngda ' + b + ': tomonlar kelisha olmadi va umumiy limit yo‘q.'],
    cancel: [(f) => 'Множитель ' + f + ' сокращён. Новая функция совпадает с прежней везде, кроме одной точки, — на графике это выколотая точка.', (f) => 'The factor ' + f + ' is cancelled. The new function coincides with the old one everywhere except at one point — a hole in the graph.', (f) => f + ' ko‘paytuvchi qisqardi. Yangi funksiya avvalgisi bilan bitta nuqtadan boshqa hamma joyda bir xil — grafikda bu teshik nuqta.'],
    conj: ['Корни ушли, множитель, дававший ноль, сокращён. Ценой стало сопряжённое выражение — оно в точке не ноль и не мешает.', 'The roots are gone and the factor that gave zero is cancelled. The price is the conjugate — it is not zero at the point and does no harm.', 'Ildizlar ketdi, nol bergan ko‘paytuvchi qisqardi. Buning narxi — qo‘shma ifoda: u nuqtada nol emas va xalaqit bermaydi.'],
    check: [(c, L) => 'Проверка: ' + c + ' — рядом с ' + L + '.', (c, L) => 'The check: ' + c + ' is close to ' + L + '.', (c, L) => 'Tekshiruv: ' + c + ' — ' + L + ' ga yaqin.'],
    checkSlow: [(c, L) => 'Проверка: ' + c + '. До ' + L + ' ещё далеко: сходимость медленная, и одно число здесь мало что доказывает — возьмите аргумент ещё ближе к пределу.', (c, L) => 'The check: ' + c + '. It is still far from ' + L + ': the convergence is slow, and one number proves little here — take an argument even closer to the limit point.', (c, L) => 'Tekshiruv: ' + c + '. ' + L + ' gacha hali uzoq: yaqinlashish sekin, bitta son bu yerda kam narsani isbotlaydi — argumentni yana yaqinroq oling.'],
    checkInf: [(c) => 'Проверка: рядом с точкой функция уже равна ' + c + '.', (c) => 'The check: near the point the function already equals ' + c + '.', (c) => 'Tekshiruv: nuqta yaqinida funksiya allaqachon ' + c + ' ga teng.'],
    sideEq: ['Стороны сошлись в одном числе. Осталось сравнить его со значением в точке.', 'The sides meet at one number. It remains to compare it with the value at the point.', 'Tomonlar bitta sonda uchrashdi. Uni nuqtadagi qiymat bilan solishtirish qoldi.'],
    sideNe: ['Стороны дают разное, поэтому общего предела нет, каким бы ни было значение в точке.', 'The sides give different results, so there is no common limit whatever the value at the point is.', 'Tomonlar har xil natija beradi, shuning uchun nuqtadagi qiymat qanday bo‘lishidan qat’i nazar umumiy limit yo‘q.'],
    sideK: ['Одна сторона уже число, другая зависит от $k$. Осталось потребовать, чтобы они совпали.', 'One side is already a number, the other depends on $k$. It remains to demand that they coincide.', 'Bir tomon allaqachon son, ikkinchisi $k$ ga bog‘liq. Ular teng bo‘lishini talab qilish qoldi.'],
    k: [(k) => 'При ' + k + ' две части графика сходятся в одной точке. При любом другом $k$ был бы скачок.', (k) => 'For ' + k + ' the two parts of the graph meet at one point. For any other $k$ there would be a jump.', (k) => k + ' da grafikning ikki qismi bitta nuqtada uchrashadi. Boshqa har qanday $k$ da sakrash bo‘lardi.'],
    tcont: ['График проходит через точку без отрыва карандаша.', 'The graph passes through the point without lifting the pencil.', 'Grafik nuqtadan qalamni uzmasdan o‘tadi.'], trem: ['Достаточно переставить одну точку, и функция станет непрерывной.', 'It is enough to move a single point and the function becomes continuous.', 'Bitta nuqtani ko‘chirish yetarli — funksiya uzluksiz bo‘ladi.'],
    tjump: [(h) => 'Высота скачка — ' + h + '. Одной точкой его не закрыть.', (h) => 'The height of the jump is ' + h + '. One point cannot close it.', (h) => 'Sakrash balandligi — ' + h + '. Uni bitta nuqta bilan yopib bo‘lmaydi.'],
    tsecond: ['Рядом с точкой значения уходят в бесконечность или не успокаиваются: графику не к чему подойти.', 'Near the point the values go to infinity or never settle: the graph has nothing to approach.', 'Nuqta yaqinida qiymatlar cheksizlikka ketadi yoki tinchlanmaydi: grafik yaqinlashadigan joy yo‘q.'],
    leads: [(a, b) => 'Вдали остаются только ' + a + ' и ' + b + ': остальные слагаемые по сравнению с ними незаметны.', (a, b) => 'Far away only ' + a + ' and ' + b + ' remain: the other terms are negligible next to them.', (a, b) => 'Uzoqda faqat ' + a + ' va ' + b + ' qoladi: qolgan hadlar ular yonida sezilmaydi.'],
    asym: [(L) => 'График прижимается к горизонтальной прямой ' + L.replace('$', '$y = ') + ' — это горизонтальная асимптота.', (L) => 'The graph presses against the horizontal line ' + L.replace('$', '$y = ') + ' — a horizontal asymptote.', (L) => 'Grafik ' + L.replace('$', '$y = ') + ' gorizontal chiziqqa yaqinlashadi — bu gorizontal asimptota.'],
    noasym: ['Числитель растёт быстрее, и горизонтальной асимптоты нет.', 'The numerator grows faster and there is no horizontal asymptote.', 'Surat tezroq o‘sadi va gorizontal asimptota yo‘q.'],
    sq2: ['Корни исчезли, а вместе с ними и неопределённость ∞ − ∞: теперь это обычная дробь.', 'The roots are gone together with the form ∞ − ∞: now it is an ordinary fraction.', 'Ildizlar bilan birga ∞ − ∞ aniqmasligi ham ketdi: endi bu oddiy kasr.'],
    eqv: ['Каждый множитель стал степенью $x$: теперь видно, кто из них приближается к нулю быстрее.', 'Every factor has become a power of $x$: now you see which of them goes to zero faster.', 'Har bir ko‘paytuvchi $x$ darajasiga aylandi: endi qaysi biri nolga tezroq borishi ko‘rinadi.'],
    eqm: [(m) => 'Около нуля вся дробь ведёт себя как ' + m + '.', (m) => 'Near zero the whole fraction behaves like ' + m + '.', (m) => 'Nol yaqinida butun kasr ' + m + ' kabi bo‘ladi.'],
    uc: [(c) => 'Основание отличается от единицы всё меньше, но степень растёт с той же скоростью. Их произведение остаётся около ' + c + '.', (c) => 'The base differs from one less and less, but the exponent grows at the same rate. Their product stays near ' + c + '.', (c) => 'Asos birdan tobora kam farq qiladi, daraja esa o‘sha tezlikda o‘sadi. Ularning ko‘paytmasi ' + c + ' atrofida qoladi.'],
    lh: [(r) => 'Новая дробь имеет тот же предел, что и прежняя.' + (r ? ' Её можно упростить: ' + r + '.' : ''), (r) => 'The new fraction has the same limit as the old one.' + (r ? ' It can be simplified: ' + r + '.' : ''), (r) => 'Yangi kasrning limiti avvalgisi bilan bir xil.' + (r ? ' Uni soddalashtirish mumkin: ' + r + '.' : '')],
    lhE: [(n) => 'Понадобилось шагов: ' + n + '.', (n) => 'Rounds needed: ' + n + '.', (n) => 'Kerak bo‘lgan qadamlar: ' + n + '.'],
    lh0: ['Правило не понадобилось — и не было бы верным: неопределённости нет.', 'The rule was not needed — and would have been wrong: there is no indeterminate form.', 'Qoida kerak bo‘lmadi — va noto‘g‘ri bo‘lardi: aniqmaslik yo‘q.'],
    epsL: [(g) => 'Разность $f(x) - L$ — это расстояние $x - a$, умноженное на ' + g + '. Второй множитель показывает, во сколько раз расстояние растягивается.', (g) => 'The difference $f(x) - L$ is the distance $x - a$ multiplied by ' + g + '. The second factor shows how many times the distance is stretched.', (g) => '$f(x) - L$ ayirma — $x - a$ masofaning ' + g + ' ga ko‘paytmasi. Ikkinchi ko‘paytuvchi masofa necha marta cho‘zilishini ko‘rsatadi.'],
    epsD: [(d) => 'Окно шириной ' + d + ' в каждую сторону гарантирует точность. Гарантия с запасом: оценка грубее, чем сама функция.', (d) => 'A window of width ' + d + ' on each side guarantees the accuracy. The guarantee has a reserve: the estimate is rougher than the function itself.', (d) => 'Har tomonga ' + d + ' kenglikdagi oyna aniqlikni kafolatlaydi. Kafolat zaxira bilan: baho funksiyaning o‘zidan qo‘polroq.'],
    epsDl: [(d) => 'Для прямой запаса нет: ' + d + ' — сразу наибольшая возможная $\\delta$.', (d) => 'For a line there is no reserve: ' + d + ' is at once the largest possible $\\delta$.', (d) => 'To‘g‘ri chiziqda zaxira yo‘q: ' + d + ' — darhol mumkin bo‘lgan eng katta $\\delta$.'],
    epsM: [(d) => 'Шире ' + d + ' брать нельзя: график выйдет из полосы. Любое меньшее окно тоже подходит — в определении нужна хотя бы одна $\\delta$.', (d) => 'It may not be wider than ' + d + ': the graph would leave the band. Any smaller window works too — the definition needs at least one $\\delta$.', (d) => d + ' dan keng olib bo‘lmaydi: grafik yo‘lakdan chiqadi. Kichikroq har qanday oyna ham yaraydi — ta’rifga kamida bitta $\\delta$ kerak.'],
    terms: [(a, b, n) => 'Первый член — ' + a + ', а член с номером ' + n + ' — уже ' + b + '.', (a, b, n) => 'The first term is ' + a + ', and the term number ' + n + ' is already ' + b + '.', (a, b, n) => 'Birinchi had — ' + a + ', ' + n + '-had esa — ' + b + '.'],
    subs: ['У сходящейся последовательности все подпоследовательности идут к одному числу.', 'In a convergent sequence all subsequences go to the same number.', 'Yaqinlashuvchi ketma-ketlikda barcha qism ketma-ketliklar bitta songa boradi.'],
    seqN: [(N, e) => 'Начиная с номера ' + N + ' все члены лежат в полосе шириной ' + e + ' вокруг предела. Уменьшите $\\varepsilon$ — номер вырастет, но всё равно найдётся.', (N, e) => 'From the number ' + N + ' on all terms lie in the band of width ' + e + ' around the limit. Make $\\varepsilon$ smaller — the number grows but still exists.', (N, e) => N + '-raqamdan boshlab barcha hadlar limit atrofidagi ' + e + ' kenglikdagi yo‘lakda yotadi. $\\varepsilon$ ni kichraytiring — raqam o‘sadi, lekin baribir topiladi.'],
    seqL: ['Члены подходят к пределу сколь угодно близко, но не обязаны стать ему равными.', 'The terms come arbitrarily close to the limit but need not become equal to it.', 'Hadlar limitga istalgancha yaqinlashadi, lekin unga teng bo‘lishi shart emas.'],
    seqN0: ['Члены вечно прыгают между двумя уровнями: такая последовательность расходится.', 'The terms jump between two levels forever: such a sequence diverges.', 'Hadlar ikki daraja orasida abadiy sakraydi: bunday ketma-ketlik uzoqlashuvchi.'],
    seqInf: ['Модули членов растут без границы: последовательность расходится.', 'The absolute values of the terms grow without a bound: the sequence diverges.', 'Hadlar moduli chegarasiz o‘sadi: ketma-ketlik uzoqlashuvchi.'],
    dqs: ['Осталось сравнить два значения: прирост функции — их разность.', 'It remains to compare the two values: the increment is their difference.', 'Ikki qiymatni solishtirish qoldi: orttirma — ularning ayirmasi.'],
    dqq: ['Буквы $h$ в знаменателе больше нет, поэтому предел можно найти подстановкой.', 'There is no $h$ in the denominator any more, so the limit is found by substitution.', 'Maxrajda endi $h$ yo‘q, shuning uchun limit qo‘yish bilan topiladi.'],
    dqn: ['Справа и слева наклоны секущих подходят к одному и тому же числу.', 'From the right and from the left the slopes of the secants come to the same number.', 'O‘ngdan ham, chapdan ham kesuvchilar qiyaliklari bitta songa yaqinlashadi.'],
    dqe: [(k) => 'Касательная имеет наклон ' + k + ': рядом с точкой график почти неотличим от неё.', (k) => 'The tangent has the slope ' + k + ': near the point the graph is almost the same as the line.', (k) => 'Urinma qiyaligi ' + k + ': nuqta yaqinida grafik undan deyarli farq qilmaydi.'],
    path: [(L) => 'Если идти этой дорогой, функция подходит к ' + L + '.', (L) => 'Along this road the function comes to ' + L + '.', (L) => 'Shu yo‘ldan borsak, funksiya ' + L + ' ga yaqinlashadi.'],
    pathNo: ['Две дороги привели к разным числам — этого достаточно, чтобы доказать: предела нет.', 'Two roads led to different numbers — this is enough to prove that there is no limit.', 'Ikki yo‘l har xil songa olib keldi — limit yo‘qligini isbotlash uchun shuning o‘zi yetarli.'],
    pathYes: [(a, b) => 'На окружности радиуса 0,1 функция отличается от предела не больше чем на ' + a + ', а на окружности радиуса 0,01 — на ' + b + '. Отклонение сжимается во всех направлениях сразу.', (a, b) => 'On the circle of radius 0.1 the function differs from the limit by at most ' + a + ', and on the circle of radius 0.01 by ' + b + '. The deviation shrinks in all directions at once.', (a, b) => 'Radiusi 0,1 aylanada funksiya limitdan ko‘pi bilan ' + a + ' ga, 0,01 aylanada esa ' + b + ' ga farq qiladi. Chetlanish barcha yo‘nalishlarda birdan qisqaradi.'],
    sqb: ['Сам множитель предела не имеет, но из этих границ не выходит никогда.', 'The factor itself has no limit, but it never leaves these bounds.', 'Ko‘paytuvchining o‘z limiti yo‘q, lekin u bu chegaralardan hech qachon chiqmaydi.'],
    sqf: ['Функция заперта между двумя простыми кривыми.', 'The function is locked between two simple curves.', 'Funksiya ikki oddiy egri chiziq orasida qamalgan.'],
    sqe: ['Коридор сузился до одной точки, и функции пришлось прийти туда же.', 'The corridor has narrowed to one point and the function had to come there too.', 'Yo‘lak bitta nuqtagacha toraydi va funksiya ham o‘sha yerga kelishga majbur.'],
  });
  function explain(p, st, lang) {
    const L = EX[lang] || EX.ru;
    const D = E.dataOf(p);
    const M = D.lm;
    const G = M.plan;
    const f = (k) => D.byName[k];
    const v = (x) => m$(E.dec(x, lang, 5));
    const lt = (r) => m$(E.limTex(r, lang));
    const t = st.type;
    const slow = () => Math.abs(f('C').value - M.L.v) > 0.15 * Math.max(1, Math.abs(M.L.v));
    const chk = () => (f('C') ? ' ' + (M.L.kind === 'num' ? (slow() ? L.checkSlow : L.check)(v(f('C').value), lt(M.L)) : L.checkInf(v(f('C').value))) : '');
    if (t === 'form') { const w = f('F').value; return w === 'num' ? L.formNum : w === 'c/0' || w === 'inf' ? L.formInf : w === 'osc' ? '' : L.formInd.replace('#', () => E.FORMT[w]); }
    if (t === 'look.l' || t === 'look.r') { const k = t === 'look.l' ? 'l' : 'r'; const q = k === 'l' ? M.L.left : M.L.right; return (/inf/.test((q || M.L).kind) ? L.nearInf : L.near)(...[1, 2, 3].map((i) => m$(E.dec(f(k + i).value, lang, 7)))); }
    if (t === 'look.e') return M.L.kind === 'none' ? L.split(lt(M.L.left), lt(M.L.right)) : L.both(lt(M.L));
    if (t === 'alg.q') return L.cancel(m$(M.factor));
    if (t === 'alg.c') return L.conj;
    if (/^(alg|trig|expo)\.e$/.test(t)) return chk().trim();
    if (t === 'side.v') return G.inK ? L.sideK : G.lim.kind === 'none' ? L.sideNe : L.sideEq;
    if (t === 'side.k') return L.k(m$('k = ' + nt(G.k, lang)));
    if (t === 'side.e') return G.inK || G.type === 'cont' ? L.tcont : G.type === 'rem' ? L.trem : G.type === 'jump' ? L.tjump(m$(nt(Math.abs(G.right.v - G.left.v), lang))) : L.tsecond;
    if (t === 'inf.c') return L.sq2;
    if (t === 'inf.d') { const q = (z) => m$(X.toTeX(X.simplify(E.monoAst(z.C, 1)), DEC(lang)).replace(/x/, z.d === 0 ? '1' : z.d === 1 ? 'x' : 'x^{' + E.limTex({ kind: 'num', v: z.d }, lang) + '}')); return L.leads(q(G.A), q(G.B)); }
    if (t === 'inf.e') return (M.L.kind === 'num' ? L.asym(lt(M.L)) : L.noasym) + chk();
    if (t === 'trig.q') return L.eqv;
    if (t === 'trig.m') return L.eqm(m$(f('m').show));
    if (t === 'expo.u') return L.uc(lt(G.c));
    if (t === 'lh.r') return L.lh(st.red ? m$(st.red) : '');
    if (t === 'lh.e') return (G.rounds.length ? L.lhE(G.rounds.length) : L.lh0) + chk();
    if (t === 'eps.l') return L.epsL(m$(f('g').show));
    if (t === 'eps.d') return (G.lin ? L.epsDl : L.epsD)(m$(E.dec(G.d, lang, 5)));
    if (t === 'eps.m') return L.epsM(v(G.dmax));
    if (t === 'seq.t') return L.terms(v(f('t1').value), v(f('t' + G.far).value), G.far);
    if (t === 'seq.s') return L.subs;
    if (t === 'seq.l') return M.L.kind === 'none' ? L.seqN0 : M.L.kind === 'num' ? L.seqL : L.seqInf;
    if (t === 'seq.n') return L.seqN(m$(String(G.N)), m$(R`\pm` + E.dec(G.eps, lang)));
    if (t === 'dq.s') return L.dqs;
    if (t === 'dq.q') return L.dqq;
    if (t === 'dq.n') return L.dqn;
    if (t === 'dq.e') return L.dqe(m$(nt(G.K, lang)));
    if (t === 'path.p') return G.ps[st.k - 1].lim.kind === 'none' ? '' : L.path(lt(G.ps[st.k - 1].lim));
    if (t === 'path.e') return M.L.kind === 'none' ? L.pathNo : L.pathYes(v(G.devs[0]), v(G.devs[1]));
    if (t === 'sq.b') return L.sqb;
    if (t === 'sq.f') return L.sqf;
    if (t === 'sq.e') return L.sqe + chk();
    return '';
  }

  /* ------------------------------------ итог ------------------------------------ */
  const SUM = split({ what: ['величина', 'quantity', 'kattalik'], val: ['значение', 'value', 'qiymat'] });
  const KEEP = {
    look: ['F', 'A', 'B', 'L'], algebra: ['F', 'g', 'L'], sides: ['A', 'B', 'k', 'L', 'V', 'T'], infty: ['F', 'p', 'A', 'q', 'B', 'L'], trig: ['F', 'm', 'L'], expo: ['F', 'u', 'c', 'L'], lhop: ['F1', 'F2', 'F3', 'Fe', 'L'],
    eps: ['L', 'g', 'M', 'dl', 'dm'], seq: ['t10', 't100', 'Le', 'Lo', 'L', 'N'], dq: ['fa', 'q', 'K', 'b'], path: ['l1', 'l2', 'l3', 'L'], squeeze: ['lo', 'hi', 'l', 'u', 'L'],
  };
  function summary(p, lang) {
    const D = E.dataOf(p);
    const ok = (p.st && p.st.ok) || {};
    const L = SUM[lang] || SUM.ru;
    const rows = [];
    D.steps.forEach((s) => {
      if (!ok[s.key]) return;
      s.fields.forEach((f) => { if (KEEP[p.kind].includes(f.name)) rows.push([m$(f.lhs), m$(f.type === 'num' ? E.limTex({ kind: 'num', v: f.value }, lang) : f.show)]); });
    });
    return { head: [L.what, L.val], rows };
  }

  const STR = split({
    title: ['Предел', 'The limit', 'Limit'],
    summary: ['Тренажёр: пределы вручную — таблицы слева и справа, 0/0, бесконечность, замечательные пределы, число e, правило Лопиталя, ε и δ, последовательности, производная по определению, пути на плоскости; задачи от ИИ и встроенный набор.', 'Practice page: limits by hand — tables from the left and from the right, 0/0, infinity, remarkable limits, the number e, L’Hôpital’s rule, ε and δ, sequences, the derivative from the definition, paths in the plane; problems from the AI and a built-in set.', 'Mashq: limitlar qo‘lda — chap va o‘ng jadvallar, 0/0, cheksizlik, ajoyib limitlar, e soni, Lopital qoidasi, ε va δ, ketma-ketliklar, ta’rif bo‘yicha hosila, tekislikdagi yo‘llar; AI masalalari va tayyor to‘plam.'],
    levels: [
      [{ name: 'Простой', desc: 'Таблицы, сокращение одного множителя, равные степени, первый замечательный предел, прямые в ε и δ.' }, { name: 'Средний', desc: 'Сопряжённое, корни на бесконечности, тип разрыва, число e, один-два шага Лопиталя, параболы в ε и δ.' }, { name: 'Сложный', desc: 'Минус бесконечность под корнем, ∞ − ∞, несколько эквивалентных, буква k, пути на плоскости, ловушки правил.' }],
      [{ name: 'Easy', desc: 'Tables, cancelling one factor, equal powers, the first remarkable limit, lines in ε and δ.' }, { name: 'Medium', desc: 'Conjugates, roots at infinity, the type of a discontinuity, the number e, one or two rounds of L’Hôpital, parabolas in ε and δ.' }, { name: 'Hard', desc: 'Minus infinity under a root, ∞ − ∞, several equivalents, the letter k, paths in the plane, traps of the rules.' }],
      [{ name: 'Oson', desc: 'Jadvallar, bitta ko‘paytuvchini qisqartirish, teng darajalar, birinchi ajoyib limit, ε va δ da to‘g‘ri chiziqlar.' }, { name: 'O‘rta', desc: 'Qo‘shma ifoda, cheksizlikdagi ildizlar, uzilish turi, e soni, bir-ikki Lopital qadami, ε va δ da parabolalar.' }, { name: 'Qiyin', desc: 'Ildiz ostida minus cheksizlik, ∞ − ∞, bir necha ekvivalent, k harfi, tekislikdagi yo‘llar, qoidalar tuzoqlari.' }],
    ],
    modesHint: [
      { guided: 'каждый шаг отдельно: значения верха и низа, множители, сопряжённое, проверка числом', free: 'только главное: вид, упрощённая функция, предел' },
      { guided: 'every step separately: the values of the top and the bottom, the factors, the conjugate, the numerical check', free: 'only the main things: the form, the simplified function, the limit' },
      { guided: 'har bir qadam alohida: surat va maxraj qiymatlari, ko‘paytuvchilar, qo‘shma ifoda, son bilan tekshirish', free: 'faqat asosiysi: ko‘rinish, soddalashgan funksiya, limit' },
    ],
  });
  LG.forEach((l) => { STR[l].kinds = KIND[l]; STR[l].kindsDesc = KDESC[l]; STR[l].lm = { t: T3[l] }; });
  // страница одного приёма: уровни описаны без чужих приёмов, название — самого приёма
  const PLV = [
    ['Одно-два действия, небольшие целые числа.', 'Дроби, корни или знак, за которым нужно следить.', 'Длинный путь, параметр или ловушка правила.'],
    ['One or two actions, small whole numbers.', 'Fractions, roots or a sign to keep an eye on.', 'A long way, a parameter or a trap of the rule.'],
    ['Bir-ikki amal, kichik butun sonlar.', 'Kasrlar, ildizlar yoki kuzatib turish kerak bo‘lgan ishora.', 'Uzun yo‘l, parametr yoki qoida tuzog‘i.'],
  ];
  if (MC.limitPart) LG.forEach((l, i) => { STR[l].title = KIND[l][MC.limitPart.kind]; STR[l].levels = STR[l].levels.map((v, j) => ({ name: v.name, desc: PLV[i][j] })); });

  Object.assign(T0, {
    HOW, KIND, KDESC, statement, howto, explain: (p, st, lang) => T0.tight(explain(p, st, lang) || ''), summary, limitTex, pieceTex, ix, sep,
    tables: { STR, INTRO, HINT, WRONG: T0.WRONG, NUDGE: T0.NUDGE, FHELP: T0.FHELP, CAT_OF: T0.CAT_OF, CAT_TEXT: T0.CAT_TEXT },
  });
})(typeof window !== 'undefined' ? window : globalThis);
