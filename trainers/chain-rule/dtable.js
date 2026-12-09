/* =====================================================================================
 * Таблица производных тренажёра «Цепное правило»: строки (функция → производная), правила
 * дифференцирования и описание каждой строки на трёх языках — что это, когда применять, как,
 * и 2–3 примера.
 *
 * Строка: f, d — функция и производная в синтаксисе тренажёра: «#» — переменная (или выделенное в поле
 * выражение; «(#)» — внутри скобок функции), {n}, {a}, {c} — параметры (params — значения по умолчанию).
 * ft, dt — TeX для таблицы: «#» — переменная, \TG, \CTG, \ATG, \ACTG, \SH, \CH, \TH, \CSC — обозначение
 * по языку (tg в ru и uz, tan в en). dom — где строка верна; k — слова для поиска.
 * Правило: t — TeX (только для чтения, в поле не вставляется).
 * Описание: about[lang] = [что это, когда применять, как]; ex — примеры: f, d — функция и производная
 * в синтаксисе тренажёра (тест tests/js/trainer.test.js сверяет d с численной производной f по wrt,
 * по умолчанию x), ft — TeX функции, st — TeX промежуточного шага (необязательно), dt — TeX ответа;
 * dl — TeX левой части «… = st = dt» (по умолчанию (ft)′, а если в ft есть « = » — (часть после последнего « = »)′);
 * p — частная производная (∂/∂wrt), vars — переменные примера.
 * brief, briefGroups — раздел страницы «Правила дифференцирования»: все правила кратко (формат — у самих списков).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const A = (ru, en, uz) => ({ ru, en, uz });

  const rows = [
    /* ---------------- степени и корни ---------------- */
    {
      g: 'pow', id: 'const', f: '{c}', d: '0', ft: 'C', dt: '0', params: { c: 5 }, k: 'const константа постоянная число constant number o‘zgarmas son',
      about: A(
        ['Производная постоянной (числа) равна нулю.', 'Когда в формуле есть слагаемое без переменной: число, $\\pi$, $e$, $\\ln 2$ или буква, которая здесь постоянна.', 'Такое слагаемое при дифференцировании просто исчезает: число не меняется, значит, скорость его изменения — ноль.'],
        ['The derivative of a constant (a number) is zero.', 'When a term has no variable in it: a number, $\\pi$, $e$, $\\ln 2$, or a letter that is constant here.', 'Such a term simply disappears when you differentiate: a number does not change, so its rate of change is zero.'],
        ['O‘zgarmasning (sonning) hosilasi nolga teng.', 'Formulada o‘zgaruvchisiz qo‘shiluvchi bo‘lganda: son, $\\pi$, $e$, $\\ln 2$ yoki bu yerda o‘zgarmas bo‘lgan harf.', 'Bunday qo‘shiluvchi differensiallashda yo‘qoladi: son o‘zgarmaydi, demak, uning o‘zgarish tezligi — nol.'],
      ),
      ex: [
        { f: '7', d: '0', ft: '7', dt: '0' },
        { f: 'x^2+5', d: '2x', ft: 'x^{2}+5', st: '2x + 0', dt: '2x' },
        { f: 'pi*x+ln(2)', d: 'pi', ft: '\\pi x + \\ln 2', st: '\\pi + 0', dt: '\\pi' },
      ],
    },
    {
      g: 'pow', id: 'x', f: '#', d: '1', ft: '#', dt: '1', k: 'x переменная variable o‘zgaruvchi линейная linear',
      about: A(
        ['Производная самой переменной равна единице.', 'Когда переменная стоит одна или с множителем: $x$, $3x$, $-x$.', 'Прямая $y = x$ поднимается на 1 при шаге 1, поэтому наклон — 1; у $kx$ наклон — $k$.'],
        ['The derivative of the variable itself is one.', 'When the variable stands alone or with a factor: $x$, $3x$, $-x$.', 'The line $y = x$ rises by 1 for a step of 1, so its slope is 1; for $kx$ the slope is $k$.'],
        ['O‘zgaruvchining o‘zining hosilasi birga teng.', 'O‘zgaruvchi yolg‘iz yoki ko‘paytuvchi bilan turganda: $x$, $3x$, $-x$.', '$y = x$ to‘g‘ri chizig‘i 1 qadamda 1 ga ko‘tariladi, shuning uchun qiyalik — 1; $kx$ da qiyalik — $k$.'],
      ),
      ex: [
        { f: 'x', d: '1', ft: 'x', dt: '1' },
        { f: '3x', d: '3', ft: '3x', st: '3\\cdot 1', dt: '3' },
        { f: '5-x', d: '-1', ft: '5-x', st: '0 - 1', dt: '-1' },
      ],
    },
    {
      g: 'pow', id: 'pow', f: '#^{n}', d: '{n}#^{n-1}', ft: '#^{n}', dt: 'n\\,#^{n-1}', params: { n: 3 }, k: 'степень power daraja квадрат square куб cube',
      about: A(
        ['Степенная функция: показатель выходит множителем, а степень уменьшается на 1.', 'Для $x^n$ с любым постоянным показателем $n$: целым, дробным, отрицательным. Корни и дроби $\\frac{1}{x^k}$ — тоже степени.', 'Запишите функцию как степень ($\\sqrt{x} = x^{1/2}$, $\\frac{1}{x^2} = x^{-2}$), умножьте на показатель и вычтите из него единицу.'],
        ['A power function: the exponent comes down as a factor, and the power drops by 1.', 'For $x^n$ with any constant exponent $n$: whole, fractional or negative. Roots and fractions $\\frac{1}{x^k}$ are powers too.', 'Write the function as a power ($\\sqrt{x} = x^{1/2}$, $\\frac{1}{x^2} = x^{-2}$), multiply by the exponent and subtract one from it.'],
        ['Darajali funksiya: ko‘rsatkich ko‘paytuvchi bo‘lib chiqadi, daraja esa 1 ga kamayadi.', 'Istalgan o‘zgarmas $n$ ko‘rsatkichli $x^n$ uchun: butun, kasr, manfiy. Ildizlar va $\\frac{1}{x^k}$ kasrlar — ham darajalar.', 'Funksiyani daraja ko‘rinishida yozing ($\\sqrt{x} = x^{1/2}$, $\\frac{1}{x^2} = x^{-2}$), ko‘rsatkichga ko‘paytiring va undan birni ayiring.'],
      ),
      ex: [
        { f: 'x^5', d: '5x^4', ft: 'x^{5}', dt: '5x^{4}' },
        { f: 'x^(-2)', d: '-2x^(-3)', ft: '\\dfrac{1}{x^{2}} = x^{-2}', st: '-2x^{-3}', dt: '-\\dfrac{2}{x^{3}}' },
        { f: 'x^(3/2)', d: '1.5x^(1/2)', ft: 'x\\sqrt{x} = x^{3/2}', st: '\\tfrac{3}{2}x^{1/2}', dt: '\\tfrac{3}{2}\\sqrt{x}' },
      ],
    },
    {
      g: 'pow', id: 'sqrt', f: 'sqrt(#)', d: '1/(2sqrt(#))', ft: '\\sqrt{#}', dt: '\\dfrac{1}{2\\sqrt{#}}', dom: 'pos', k: 'sqrt корень квадратный root ildiz',
      about: A(
        ['Квадратный корень — степень $\\tfrac12$, поэтому его производная — $\\tfrac12 x^{-1/2}$.', 'Когда в формуле $\\sqrt{x}$ или корень из выражения (тогда ещё цепное правило). Верно при $x > 0$: в нуле у корня вертикальная касательная.', 'Корень переходит в знаменатель с двойкой: $\\frac{1}{2\\sqrt{x}}$. Для $\\sqrt{u}$ домножьте на $u\'$.'],
        ['A square root is the power $\\tfrac12$, so its derivative is $\\tfrac12 x^{-1/2}$.', 'When the formula has $\\sqrt{x}$ or the root of an expression (then add the chain rule). Valid for $x > 0$: at zero the root has a vertical tangent.', 'The root moves to the denominator with a 2: $\\frac{1}{2\\sqrt{x}}$. For $\\sqrt{u}$ multiply by $u\'$.'],
        ['Kvadrat ildiz — $\\tfrac12$ daraja, shuning uchun uning hosilasi — $\\tfrac12 x^{-1/2}$.', 'Formulada $\\sqrt{x}$ yoki ifodaning ildizi bo‘lganda (unda zanjir qoidasi ham). $x > 0$ da to‘g‘ri: nolda ildizning urinmasi vertikal.', 'Ildiz ikki bilan maxrajga o‘tadi: $\\frac{1}{2\\sqrt{x}}$. $\\sqrt{u}$ uchun $u\'$ ga ko‘paytiring.'],
      ),
      ex: [
        { f: 'sqrt(x)', d: '1/(2sqrt(x))', ft: '\\sqrt{x}', dt: '\\dfrac{1}{2\\sqrt{x}}' },
        { f: '6sqrt(x)', d: '3/sqrt(x)', ft: '6\\sqrt{x}', st: '6\\cdot\\dfrac{1}{2\\sqrt{x}}', dt: '\\dfrac{3}{\\sqrt{x}}' },
        { f: 'sqrt(x^2+1)', d: 'x/sqrt(x^2+1)', ft: '\\sqrt{x^{2}+1}', st: '\\dfrac{1}{2\\sqrt{x^{2}+1}}\\cdot 2x', dt: '\\dfrac{x}{\\sqrt{x^{2}+1}}' },
      ],
    },
    {
      g: 'pow', id: 'cbrt', f: 'cbrt(#)', d: '1/(3cbrt(#)^2)', ft: '\\sqrt[3]{#}', dt: '\\dfrac{1}{3\\sqrt[3]{#^{2}}}', dom: 'nz', k: 'cbrt корень кубический cube root kub ildiz',
      about: A(
        ['Кубический корень — степень $\\tfrac13$: производная $\\tfrac13 x^{-2/3}$.', 'Когда в формуле $\\sqrt[3]{x}$. В отличие от квадратного, он определён и при отрицательных $x$; не дифференцируем только в нуле.', 'Корень уходит в знаменатель с тройкой, а под ним — квадрат: $\\frac{1}{3\\sqrt[3]{x^2}}$.'],
        ['A cube root is the power $\\tfrac13$: its derivative is $\\tfrac13 x^{-2/3}$.', 'When the formula has $\\sqrt[3]{x}$. Unlike the square root, it is defined for negative $x$ too; it is not differentiable only at zero.', 'The root goes to the denominator with a 3, and a square sits under it: $\\frac{1}{3\\sqrt[3]{x^2}}$.'],
        ['Kub ildiz — $\\tfrac13$ daraja: hosilasi $\\tfrac13 x^{-2/3}$.', 'Formulada $\\sqrt[3]{x}$ bo‘lganda. Kvadrat ildizdan farqli, u manfiy $x$ da ham aniqlangan; faqat nolda differensiallanmaydi.', 'Ildiz uch bilan maxrajga o‘tadi, ostida esa kvadrat: $\\frac{1}{3\\sqrt[3]{x^2}}$.'],
      ),
      ex: [
        { f: 'cbrt(x)', d: '1/(3cbrt(x)^2)', ft: '\\sqrt[3]{x}', dt: '\\dfrac{1}{3\\sqrt[3]{x^{2}}}' },
        { f: '6cbrt(x)', d: '2/cbrt(x)^2', ft: '6\\sqrt[3]{x}', st: '6\\cdot\\dfrac{1}{3\\sqrt[3]{x^{2}}}', dt: '\\dfrac{2}{\\sqrt[3]{x^{2}}}' },
      ],
    },
    {
      g: 'pow', id: 'inv', f: '1/#', d: '-1/#^2', ft: '\\dfrac{1}{#}', dt: '-\\dfrac{1}{#^{2}}', dom: 'nz', k: 'дробь обратная гипербола reciprocal hyperbola kasr',
      about: A(
        ['Обратная величина $\\frac1x = x^{-1}$: производная $-x^{-2}$.', 'Когда переменная стоит в знаменателе одна: $\\frac{1}{x}$, $\\frac{5}{x}$. Для выражения в знаменателе — вместе с цепным правилом или правилом частного.', 'Знак меняется на минус, а знаменатель возводится в квадрат: $-\\frac{1}{x^2}$.'],
        ['The reciprocal $\\frac1x = x^{-1}$: its derivative is $-x^{-2}$.', 'When the variable stands alone in the denominator: $\\frac{1}{x}$, $\\frac{5}{x}$. For an expression in the denominator, use it with the chain rule or the quotient rule.', 'The sign becomes minus and the denominator is squared: $-\\frac{1}{x^2}$.'],
        ['Teskari miqdor $\\frac1x = x^{-1}$: hosilasi $-x^{-2}$.', 'O‘zgaruvchi maxrajda yolg‘iz turganda: $\\frac{1}{x}$, $\\frac{5}{x}$. Maxrajdagi ifoda uchun — zanjir qoidasi yoki bo‘linma qoidasi bilan.', 'Ishora minusga o‘zgaradi, maxraj esa kvadratga ko‘tariladi: $-\\frac{1}{x^2}$.'],
      ),
      ex: [
        { f: '1/x', d: '-1/x^2', ft: '\\dfrac{1}{x}', dt: '-\\dfrac{1}{x^{2}}' },
        { f: '5/x', d: '-5/x^2', ft: '\\dfrac{5}{x}', st: '5\\cdot\\left(-\\dfrac{1}{x^{2}}\\right)', dt: '-\\dfrac{5}{x^{2}}' },
        { f: '1/(2x+1)', d: '-2/(2x+1)^2', ft: '\\dfrac{1}{2x+1}', st: '-\\dfrac{1}{(2x+1)^{2}}\\cdot 2', dt: '-\\dfrac{2}{(2x+1)^{2}}' },
      ],
    },
    {
      g: 'pow', id: 'abs', f: 'abs(#)', d: '#/abs(#)', ft: '|#|', dt: '\\dfrac{#}{|#|}', dom: 'nz', k: 'abs модуль absolute value modul',
      about: A(
        ['Модуль: при $x > 0$ это $x$ (наклон 1), при $x < 0$ — это $-x$ (наклон $-1$).', 'Когда в формуле $|x|$ или модуль выражения. В нуле у модуля излом, производной там нет.', 'Производная — знак переменной: $\\frac{x}{|x|}$ равно $1$ справа от нуля и $-1$ слева. Для $|u|$ домножьте на $u\'$.'],
        ['The absolute value: for $x > 0$ it is $x$ (slope 1), for $x < 0$ it is $-x$ (slope $-1$).', 'When the formula has $|x|$ or the absolute value of an expression. At zero it has a corner, and there is no derivative there.', 'The derivative is the sign of the variable: $\\frac{x}{|x|}$ equals $1$ to the right of zero and $-1$ to the left. For $|u|$ multiply by $u\'$.'],
        ['Modul: $x > 0$ da bu $x$ (qiyalik 1), $x < 0$ da — $-x$ (qiyalik $-1$).', 'Formulada $|x|$ yoki ifodaning moduli bo‘lganda. Nolda modulning sinig‘i bor, u yerda hosila yo‘q.', 'Hosila — o‘zgaruvchining ishorasi: $\\frac{x}{|x|}$ noldan o‘ngda $1$, chapda $-1$. $|u|$ uchun $u\'$ ga ko‘paytiring.'],
      ),
      ex: [
        { f: 'abs(x)', d: 'x/abs(x)', ft: '|x|', dt: '\\dfrac{x}{|x|}' },
        { f: 'abs(3x-1)', d: '3(3x-1)/abs(3x-1)', ft: '|3x-1|', st: '\\dfrac{3x-1}{|3x-1|}\\cdot 3', dt: '\\dfrac{3(3x-1)}{|3x-1|}' },
      ],
    },

    /* ---------------- показательные и логарифмы ---------------- */
    {
      g: 'exp', id: 'exp', f: 'e^#', d: 'e^#', ft: 'e^{#}', dt: 'e^{#}', k: 'exp экспонента exponent eksponenta e',
      about: A(
        ['Экспонента — единственная (с точностью до множителя) функция, равная своей производной.', 'Когда в формуле $e^x$ или $e$ в степени выражения (тогда ещё цепное правило: $(e^u)\' = e^u u\'$).', 'Ничего не меняется: $(e^x)\' = e^x$. Если в показателе выражение, домножьте на его производную.'],
        ['The exponential is the only function (up to a factor) equal to its own derivative.', 'When the formula has $e^x$ or $e$ raised to an expression (then add the chain rule: $(e^u)\' = e^u u\'$).', 'Nothing changes: $(e^x)\' = e^x$. If the exponent is an expression, multiply by its derivative.'],
        ['Eksponenta — o‘z hosilasiga teng yagona (ko‘paytuvchi aniqligida) funksiya.', 'Formulada $e^x$ yoki ifoda darajasidagi $e$ bo‘lganda (unda zanjir qoidasi ham: $(e^u)\' = e^u u\'$).', 'Hech narsa o‘zgarmaydi: $(e^x)\' = e^x$. Ko‘rsatkichda ifoda bo‘lsa, uning hosilasiga ko‘paytiring.'],
      ),
      ex: [
        { f: 'e^x', d: 'e^x', ft: 'e^{x}', dt: 'e^{x}' },
        { f: '4e^x', d: '4e^x', ft: '4e^{x}', dt: '4e^{x}' },
        { f: 'e^(3x)', d: '3e^(3x)', ft: 'e^{3x}', st: 'e^{3x}\\cdot 3', dt: '3e^{3x}' },
      ],
    },
    {
      g: 'exp', id: 'ax', f: '{a}^#', d: '{a}^#*ln({a})', ft: 'a^{#}', dt: 'a^{#}\\ln a', params: { a: 2 }, dom: 'a', k: 'показательная степень с переменным показателем exponential ko‘rsatkichli',
      about: A(
        ['Показательная функция с основанием $a$: производная — она сама, умноженная на $\\ln a$.', 'Когда переменная стоит в показателе, а основание — постоянное число: $2^x$, $10^x$, $0{,}5^x$. Не путайте с $x^n$, где переменная в основании.', 'Перепишите $a^x = e^{x\\ln a}$ — отсюда множитель $\\ln a$. При $a = e$ получается $(e^x)\' = e^x$.'],
        ['An exponential function with base $a$: its derivative is itself times $\\ln a$.', 'When the variable is in the exponent and the base is a constant number: $2^x$, $10^x$, $0.5^x$. Do not confuse it with $x^n$, where the variable is in the base.', 'Rewrite $a^x = e^{x\\ln a}$, which gives the factor $\\ln a$. For $a = e$ you get $(e^x)\' = e^x$.'],
        ['$a$ asosli ko‘rsatkichli funksiya: hosilasi — o‘zi, $\\ln a$ ga ko‘paytirilgan.', 'O‘zgaruvchi ko‘rsatkichda, asos esa o‘zgarmas son bo‘lganda: $2^x$, $10^x$, $0{,}5^x$. O‘zgaruvchi asosda turgan $x^n$ bilan adashtirmang.', '$a^x = e^{x\\ln a}$ deb qayta yozing — $\\ln a$ ko‘paytuvchi shundan. $a = e$ da $(e^x)\' = e^x$ chiqadi.'],
      ),
      ex: [
        { f: '2^x', d: '2^x*ln(2)', ft: '2^{x}', dt: '2^{x}\\ln 2' },
        { f: '10^x', d: '10^x*ln(10)', ft: '10^{x}', dt: '10^{x}\\ln 10' },
        { f: '3^(2x)', d: '2*3^(2x)*ln(3)', ft: '3^{2x}', st: '3^{2x}\\ln 3\\cdot 2', dt: '2\\cdot 3^{2x}\\ln 3' },
      ],
    },
    {
      g: 'exp', id: 'ln', f: 'ln(#)', d: '1/#', ft: '\\ln #', dt: '\\dfrac{1}{#}', dom: 'pos', k: 'ln логарифм натуральный natural logarithm logarifm',
      about: A(
        ['Натуральный логарифм: его производная — обратная величина $\\frac1x$.', 'Когда в формуле $\\ln x$ или логарифм выражения (тогда $(\\ln u)\' = \\frac{u\'}{u}$). Верно при $x > 0$.', 'Логарифм превращается в дробь $\\frac{1}{x}$. Полезно: логарифм произведения сначала разложите в сумму — так дифференцировать проще.'],
        ['The natural logarithm: its derivative is the reciprocal $\\frac1x$.', 'When the formula has $\\ln x$ or the logarithm of an expression (then $(\\ln u)\' = \\frac{u\'}{u}$). Valid for $x > 0$.', 'The logarithm turns into the fraction $\\frac{1}{x}$. Handy: first split the logarithm of a product into a sum, which is easier to differentiate.'],
        ['Natural logarifm: hosilasi — teskari miqdor $\\frac1x$.', 'Formulada $\\ln x$ yoki ifodaning logarifmi bo‘lganda (unda $(\\ln u)\' = \\frac{u\'}{u}$). $x > 0$ da to‘g‘ri.', 'Logarifm $\\frac{1}{x}$ kasrga aylanadi. Foydali: ko‘paytmaning logarifmini avval yig‘indiga ajrating — shunday differensiallash oson.'],
      ),
      ex: [
        { f: 'ln(x)', d: '1/x', ft: '\\ln x', dt: '\\dfrac{1}{x}' },
        { f: 'ln(5x)', d: '1/x', ft: '\\ln 5x = \\ln 5 + \\ln x', st: '0 + \\dfrac{1}{x}', dt: '\\dfrac{1}{x}' },
        { f: 'ln(x^2+1)', d: '2x/(x^2+1)', ft: '\\ln(x^{2}+1)', st: '\\dfrac{1}{x^{2}+1}\\cdot 2x', dt: '\\dfrac{2x}{x^{2}+1}' },
      ],
    },
    {
      g: 'exp', id: 'lnabs', f: 'ln(abs(#))', d: '1/#', ft: '\\ln|#|', dt: '\\dfrac{1}{#}', dom: 'nz', k: 'ln модуль abs логарифм logarithm logarifm',
      about: A(
        ['Логарифм модуля: производная та же, $\\frac1x$, но верна и при отрицательных $x$.', 'Когда переменная может быть отрицательной: $\\ln|x|$ определён при всех $x \\ne 0$. Часто встречается как первообразная $\\frac1x$.', 'При $x < 0$: $\\ln|x| = \\ln(-x)$, и по цепному правилу $\\frac{1}{-x}\\cdot(-1) = \\frac1x$ — тот же ответ.'],
        ['The logarithm of the absolute value: the same derivative $\\frac1x$, but valid for negative $x$ too.', 'When the variable can be negative: $\\ln|x|$ is defined for all $x \\ne 0$. It often appears as the antiderivative of $\\frac1x$.', 'For $x < 0$: $\\ln|x| = \\ln(-x)$, and by the chain rule $\\frac{1}{-x}\\cdot(-1) = \\frac1x$, the same answer.'],
        ['Modul logarifmi: hosilasi o‘sha $\\frac1x$, lekin manfiy $x$ da ham to‘g‘ri.', 'O‘zgaruvchi manfiy bo‘lishi mumkin bo‘lganda: $\\ln|x|$ barcha $x \\ne 0$ da aniqlangan. Ko‘pincha $\\frac1x$ ning boshlang‘ich funksiyasi sifatida uchraydi.', '$x < 0$ da: $\\ln|x| = \\ln(-x)$, zanjir qoidasi bo‘yicha $\\frac{1}{-x}\\cdot(-1) = \\frac1x$ — o‘sha javob.'],
      ),
      ex: [
        { f: 'ln(abs(x))', d: '1/x', ft: '\\ln|x|', dt: '\\dfrac{1}{x}' },
        { f: 'ln(abs(2x-3))', d: '2/(2x-3)', ft: '\\ln|2x-3|', st: '\\dfrac{1}{2x-3}\\cdot 2', dt: '\\dfrac{2}{2x-3}' },
      ],
    },
    {
      g: 'exp', id: 'loga', f: 'ln(#)/ln({a})', d: '1/(#*ln({a}))', ft: '\\log_a #', dt: '\\dfrac{1}{#\\,\\ln a}', params: { a: 10 }, dom: 'posa', k: 'log логарифм основание base logarithm logarifm lg log2',
      about: A(
        ['Логарифм по основанию $a$: как натуральный, но с лишним множителем $\\frac{1}{\\ln a}$.', 'Когда в формуле $\\log_2 x$, $\\lg x = \\log_{10} x$ или другой логарифм не по основанию $e$.', 'Перейдите к натуральному: $\\log_a x = \\frac{\\ln x}{\\ln a}$, а $\\ln a$ — просто число в знаменателе.'],
        ['The logarithm to base $a$: like the natural one, but with an extra factor $\\frac{1}{\\ln a}$.', 'When the formula has $\\log_2 x$, $\\lg x = \\log_{10} x$ or another logarithm not to base $e$.', 'Switch to the natural one: $\\log_a x = \\frac{\\ln x}{\\ln a}$, and $\\ln a$ is just a number in the denominator.'],
        ['$a$ asosli logarifm: natural kabi, lekin ortiqcha $\\frac{1}{\\ln a}$ ko‘paytuvchi bilan.', 'Formulada $\\log_2 x$, $\\lg x = \\log_{10} x$ yoki $e$ asosli bo‘lmagan boshqa logarifm bo‘lganda.', 'Naturalga o‘ting: $\\log_a x = \\frac{\\ln x}{\\ln a}$, $\\ln a$ esa maxrajdagi oddiy son.'],
      ),
      ex: [
        { f: 'log2(x)', d: '1/(x*ln(2))', ft: '\\log_2 x', dt: '\\dfrac{1}{x\\ln 2}' },
        { f: 'lg(x)', d: '1/(x*ln(10))', ft: '\\lg x', dt: '\\dfrac{1}{x\\ln 10}' },
        { f: 'log2(x^2+1)', d: '2x/((x^2+1)*ln(2))', ft: '\\log_2(x^{2}+1)', st: '\\dfrac{1}{(x^{2}+1)\\ln 2}\\cdot 2x', dt: '\\dfrac{2x}{(x^{2}+1)\\ln 2}' },
      ],
    },

    /* ---------------- тригонометрические ---------------- */
    {
      g: 'trig', id: 'sin', f: 'sin(#)', d: 'cos(#)', ft: '\\sin #', dt: '\\cos #', k: 'sin синус sine sinus',
      about: A(
        ['Производная синуса — косинус.', 'Когда в формуле $\\sin x$ или синус выражения (тогда ещё цепное правило). Угол — в радианах.', 'Замените $\\sin$ на $\\cos$ с тем же аргументом; если аргумент — выражение, домножьте на его производную.'],
        ['The derivative of the sine is cosine.', 'When the formula has $\\sin x$ or the sine of an expression (then add the chain rule). The angle is in radians.', 'Replace $\\sin$ with $\\cos$ of the same argument; if the argument is an expression, multiply by its derivative.'],
        ['Sinusning hosilasi — kosinus.', 'Formulada $\\sin x$ yoki ifodaning sinusi bo‘lganda (unda zanjir qoidasi ham). Burchak — radianda.', '$\\sin$ ni xuddi shu argumentli $\\cos$ ga almashtiring; argument ifoda bo‘lsa, uning hosilasiga ko‘paytiring.'],
      ),
      ex: [
        { f: 'sin(x)', d: 'cos(x)', ft: '\\sin x', dt: '\\cos x' },
        { f: '3sin(x)', d: '3cos(x)', ft: '3\\sin x', dt: '3\\cos x' },
        { f: 'sin(x^2)', d: '2x*cos(x^2)', ft: '\\sin x^{2}', st: '\\cos x^{2}\\cdot 2x', dt: '2x\\cos x^{2}' },
      ],
    },
    {
      g: 'trig', id: 'cos', f: 'cos(#)', d: '-sin(#)', ft: '\\cos #', dt: '-\\sin #', k: 'cos косинус cosine kosinus',
      about: A(
        ['Производная косинуса — синус со знаком минус.', 'Когда в формуле $\\cos x$ или косинус выражения. Самая частая ошибка здесь — потерять минус.', 'Замените $\\cos$ на $-\\sin$ с тем же аргументом; для выражения внутри — домножьте на его производную.'],
        ['The derivative of the cosine is minus sine.', 'When the formula has $\\cos x$ or the cosine of an expression. The most common mistake here is losing the minus.', 'Replace $\\cos$ with $-\\sin$ of the same argument; for an expression inside, multiply by its derivative.'],
        ['Kosinusning hosilasi — minus ishorali sinus.', 'Formulada $\\cos x$ yoki ifodaning kosinusi bo‘lganda. Bu yerda eng ko‘p xato — minusni yo‘qotish.', '$\\cos$ ni xuddi shu argumentli $-\\sin$ ga almashtiring; ichidagi ifoda uchun — uning hosilasiga ko‘paytiring.'],
      ),
      ex: [
        { f: 'cos(x)', d: '-sin(x)', ft: '\\cos x', dt: '-\\sin x' },
        { f: '2cos(x)+x', d: '-2sin(x)+1', ft: '2\\cos x + x', dt: '-2\\sin x + 1' },
        { f: 'cos(5x)', d: '-5sin(5x)', ft: '\\cos 5x', st: '-\\sin 5x\\cdot 5', dt: '-5\\sin 5x' },
      ],
    },
    {
      g: 'trig', id: 'tan', f: 'tan(#)', d: '1/cos(#)^2', ft: '\\TG #', dt: '\\dfrac{1}{\\cos^{2} #}', dom: 'cos', k: 'tg tan тангенс tangent tangens',
      about: A(
        ['Производная тангенса — $\\frac{1}{\\cos^2 x}$, то же самое, что $1 + \\TG^2 x$.', 'Когда в формуле $\\TG x$. Верно там, где $\\cos x \\ne 0$, то есть тангенс определён.', 'Получается из правила частного для $\\frac{\\sin x}{\\cos x}$: в числителе выходит $\\cos^2 x + \\sin^2 x = 1$.'],
        ['The derivative of the tangent is $\\frac{1}{\\cos^2 x}$, the same as $1 + \\TG^2 x$.', 'When the formula has $\\TG x$. Valid where $\\cos x \\ne 0$, that is, where the tangent is defined.', 'It follows from the quotient rule for $\\frac{\\sin x}{\\cos x}$: the numerator becomes $\\cos^2 x + \\sin^2 x = 1$.'],
        ['Tangensning hosilasi — $\\frac{1}{\\cos^2 x}$, bu $1 + \\TG^2 x$ bilan bir xil.', 'Formulada $\\TG x$ bo‘lganda. $\\cos x \\ne 0$ bo‘lgan joyda, ya’ni tangens aniqlangan joyda to‘g‘ri.', '$\\frac{\\sin x}{\\cos x}$ uchun bo‘linma qoidasidan chiqadi: suratda $\\cos^2 x + \\sin^2 x = 1$ hosil bo‘ladi.'],
      ),
      ex: [
        { f: 'tan(x)', d: '1/cos(x)^2', ft: '\\TG x', dt: '\\dfrac{1}{\\cos^{2} x}' },
        { f: 'tan(2x)', d: '2/cos(2x)^2', ft: '\\TG 2x', st: '\\dfrac{1}{\\cos^{2} 2x}\\cdot 2', dt: '\\dfrac{2}{\\cos^{2} 2x}' },
      ],
    },
    {
      g: 'trig', id: 'cot', f: 'cot(#)', d: '-1/sin(#)^2', ft: '\\CTG #', dt: '-\\dfrac{1}{\\sin^{2} #}', dom: 'sin', k: 'ctg cot котангенс cotangent kotangens',
      about: A(
        ['Производная котангенса — $-\\frac{1}{\\sin^2 x}$.', 'Когда в формуле $\\CTG x$. Верно там, где $\\sin x \\ne 0$.', 'Как у тангенса, но синус и косинус меняются местами и появляется минус.'],
        ['The derivative of the cotangent is $-\\frac{1}{\\sin^2 x}$.', 'When the formula has $\\CTG x$. Valid where $\\sin x \\ne 0$.', 'Like for the tangent, but sine and cosine swap places and a minus appears.'],
        ['Kotangensning hosilasi — $-\\frac{1}{\\sin^2 x}$.', 'Formulada $\\CTG x$ bo‘lganda. $\\sin x \\ne 0$ bo‘lgan joyda to‘g‘ri.', 'Tangensdagidek, lekin sinus va kosinus o‘rin almashadi va minus paydo bo‘ladi.'],
      ),
      ex: [
        { f: 'cot(x)', d: '-1/sin(x)^2', ft: '\\CTG x', dt: '-\\dfrac{1}{\\sin^{2} x}' },
        { f: 'cot(3x)', d: '-3/sin(3x)^2', ft: '\\CTG 3x', st: '-\\dfrac{1}{\\sin^{2} 3x}\\cdot 3', dt: '-\\dfrac{3}{\\sin^{2} 3x}' },
      ],
    },
    {
      g: 'trig', id: 'sec', f: 'sec(#)', d: 'sec(#)*tan(#)', ft: '\\sec #', dt: '\\sec #\\,\\TG #', dom: 'cos', k: 'sec секанс secant sekans',
      about: A(
        ['Секанс $\\sec x = \\frac{1}{\\cos x}$; его производная — $\\sec x\\,\\TG x$.', 'Когда в формуле $\\frac{1}{\\cos x}$ или $\\sec x$ (чаще в англоязычных книгах). Верно при $\\cos x \\ne 0$.', 'По цепному правилу: $(\\cos x)^{-1}$ даёт $-(\\cos x)^{-2}\\cdot(-\\sin x) = \\frac{\\sin x}{\\cos^2 x}$.'],
        ['The secant $\\sec x = \\frac{1}{\\cos x}$; its derivative is $\\sec x\\,\\TG x$.', 'When the formula has $\\frac{1}{\\cos x}$ or $\\sec x$. Valid for $\\cos x \\ne 0$.', 'By the chain rule: $(\\cos x)^{-1}$ gives $-(\\cos x)^{-2}\\cdot(-\\sin x) = \\frac{\\sin x}{\\cos^2 x}$.'],
        ['Sekans $\\sec x = \\frac{1}{\\cos x}$; hosilasi — $\\sec x\\,\\TG x$.', 'Formulada $\\frac{1}{\\cos x}$ yoki $\\sec x$ bo‘lganda. $\\cos x \\ne 0$ da to‘g‘ri.', 'Zanjir qoidasi bo‘yicha: $(\\cos x)^{-1}$ dan $-(\\cos x)^{-2}\\cdot(-\\sin x) = \\frac{\\sin x}{\\cos^2 x}$ chiqadi.'],
      ),
      ex: [
        { f: '1/cos(x)', d: 'sin(x)/cos(x)^2', ft: '\\dfrac{1}{\\cos x}', st: '-\\dfrac{1}{\\cos^{2} x}\\cdot(-\\sin x)', dt: '\\dfrac{\\sin x}{\\cos^{2} x}' },
        { f: 'sec(2x)', d: '2sec(2x)*tan(2x)', ft: '\\sec 2x', st: '\\sec 2x\\,\\TG 2x\\cdot 2', dt: '2\\sec 2x\\,\\TG 2x' },
      ],
    },
    {
      g: 'trig', id: 'csc', f: 'csc(#)', d: '-csc(#)*cot(#)', ft: '\\CSC #', dt: '-\\CSC #\\,\\CTG #', dom: 'sin', k: 'csc cosec косеканс cosecant kosekans',
      about: A(
        ['Косеканс $\\CSC x = \\frac{1}{\\sin x}$; его производная — $-\\CSC x\\,\\CTG x$.', 'Когда в формуле $\\frac{1}{\\sin x}$. Верно при $\\sin x \\ne 0$.', 'По цепному правилу: $(\\sin x)^{-1}$ даёт $-(\\sin x)^{-2}\\cos x = -\\frac{\\cos x}{\\sin^2 x}$.'],
        ['The cosecant $\\CSC x = \\frac{1}{\\sin x}$; its derivative is $-\\CSC x\\,\\CTG x$.', 'When the formula has $\\frac{1}{\\sin x}$. Valid for $\\sin x \\ne 0$.', 'By the chain rule: $(\\sin x)^{-1}$ gives $-(\\sin x)^{-2}\\cos x = -\\frac{\\cos x}{\\sin^2 x}$.'],
        ['Kosekans $\\CSC x = \\frac{1}{\\sin x}$; hosilasi — $-\\CSC x\\,\\CTG x$.', 'Formulada $\\frac{1}{\\sin x}$ bo‘lganda. $\\sin x \\ne 0$ da to‘g‘ri.', 'Zanjir qoidasi bo‘yicha: $(\\sin x)^{-1}$ dan $-(\\sin x)^{-2}\\cos x = -\\frac{\\cos x}{\\sin^2 x}$ chiqadi.'],
      ),
      ex: [
        { f: '1/sin(x)', d: '-cos(x)/sin(x)^2', ft: '\\dfrac{1}{\\sin x}', st: '-\\dfrac{1}{\\sin^{2} x}\\cdot\\cos x', dt: '-\\dfrac{\\cos x}{\\sin^{2} x}' },
        { f: 'csc(4x)', d: '-4csc(4x)*cot(4x)', ft: '\\CSC 4x', st: '-\\CSC 4x\\,\\CTG 4x\\cdot 4', dt: '-4\\CSC 4x\\,\\CTG 4x' },
      ],
    },

    /* ---------------- обратные тригонометрические ---------------- */
    {
      g: 'inv', id: 'asin', f: 'arcsin(#)', d: '1/sqrt(1-#^2)', ft: '\\arcsin #', dt: '\\dfrac{1}{\\sqrt{1-#^{2}}}', dom: 'unit', k: 'arcsin арксинус arcsine arksinus',
      about: A(
        ['Арксинус — угол, синус которого равен $x$; производная $\\frac{1}{\\sqrt{1-x^2}}$.', 'Когда в формуле $\\arcsin x$. Верно при $|x| < 1$: на концах отрезка $[-1; 1]$ касательная вертикальна.', 'Выводится по правилу производной обратной функции: $\\frac{1}{\\cos y}$ при $y = \\arcsin x$, а $\\cos y = \\sqrt{1-x^2}$.'],
        ['The arcsine is the angle whose sine is $x$; its derivative is $\\frac{1}{\\sqrt{1-x^2}}$.', 'When the formula has $\\arcsin x$. Valid for $|x| < 1$: at the ends of $[-1, 1]$ the tangent is vertical.', 'It comes from the inverse function rule: $\\frac{1}{\\cos y}$ with $y = \\arcsin x$, and $\\cos y = \\sqrt{1-x^2}$.'],
        ['Arksinus — sinusi $x$ ga teng burchak; hosilasi $\\frac{1}{\\sqrt{1-x^2}}$.', 'Formulada $\\arcsin x$ bo‘lganda. $|x| < 1$ da to‘g‘ri: $[-1; 1]$ kesma uchlarida urinma vertikal.', 'Teskari funksiya hosilasi qoidasidan chiqadi: $y = \\arcsin x$ da $\\frac{1}{\\cos y}$, $\\cos y = \\sqrt{1-x^2}$.'],
      ),
      ex: [
        { f: 'arcsin(x)', d: '1/sqrt(1-x^2)', ft: '\\arcsin x', dt: '\\dfrac{1}{\\sqrt{1-x^{2}}}' },
        { f: 'arcsin(x/2)', d: '1/sqrt(4-x^2)', ft: '\\arcsin\\dfrac{x}{2}', st: '\\dfrac{1}{\\sqrt{1-x^{2}/4}}\\cdot\\dfrac12', dt: '\\dfrac{1}{\\sqrt{4-x^{2}}}' },
      ],
    },
    {
      g: 'inv', id: 'acos', f: 'arccos(#)', d: '-1/sqrt(1-#^2)', ft: '\\arccos #', dt: '-\\dfrac{1}{\\sqrt{1-#^{2}}}', dom: 'unit', k: 'arccos арккосинус arccosine arkkosinus',
      about: A(
        ['Арккосинус: производная — как у арксинуса, но со знаком минус.', 'Когда в формуле $\\arccos x$. Верно при $|x| < 1$.', 'Так как $\\arccos x = \\frac{\\pi}{2} - \\arcsin x$, производные отличаются только знаком.'],
        ['The arccosine: the derivative is like that of the arcsine, but with a minus sign.', 'When the formula has $\\arccos x$. Valid for $|x| < 1$.', 'Since $\\arccos x = \\frac{\\pi}{2} - \\arcsin x$, the derivatives differ only in sign.'],
        ['Arkkosinus: hosilasi — arksinusnikidek, lekin minus ishorali.', 'Formulada $\\arccos x$ bo‘lganda. $|x| < 1$ da to‘g‘ri.', '$\\arccos x = \\frac{\\pi}{2} - \\arcsin x$ bo‘lgani uchun hosilalar faqat ishorasi bilan farq qiladi.'],
      ),
      ex: [
        { f: 'arccos(x)', d: '-1/sqrt(1-x^2)', ft: '\\arccos x', dt: '-\\dfrac{1}{\\sqrt{1-x^{2}}}' },
        { f: 'arccos(2x)', d: '-2/sqrt(1-4x^2)', ft: '\\arccos 2x', st: '-\\dfrac{1}{\\sqrt{1-4x^{2}}}\\cdot 2', dt: '-\\dfrac{2}{\\sqrt{1-4x^{2}}}' },
      ],
    },
    {
      g: 'inv', id: 'atan', f: 'arctan(#)', d: '1/(1+#^2)', ft: '\\ATG #', dt: '\\dfrac{1}{1+#^{2}}', k: 'arctg arctan арктангенс arctangent arktangens',
      about: A(
        ['Арктангенс: производная $\\frac{1}{1+x^2}$ — определена при всех $x$.', 'Когда в формуле $\\ATG x$; часто в ответах интегралов вида $\\int\\frac{dx}{1+x^2}$.', 'По правилу обратной функции: $\\cos^2 y = \\frac{1}{1+\\TG^2 y} = \\frac{1}{1+x^2}$.'],
        ['The arctangent: its derivative $\\frac{1}{1+x^2}$ is defined for all $x$.', 'When the formula has $\\ATG x$; it often appears in integrals like $\\int\\frac{dx}{1+x^2}$.', 'By the inverse function rule: $\\cos^2 y = \\frac{1}{1+\\TG^2 y} = \\frac{1}{1+x^2}$.'],
        ['Arktangens: hosilasi $\\frac{1}{1+x^2}$ — barcha $x$ da aniqlangan.', 'Formulada $\\ATG x$ bo‘lganda; ko‘pincha $\\int\\frac{dx}{1+x^2}$ kabi integrallarda uchraydi.', 'Teskari funksiya qoidasi bo‘yicha: $\\cos^2 y = \\frac{1}{1+\\TG^2 y} = \\frac{1}{1+x^2}$.'],
      ),
      ex: [
        { f: 'arctan(x)', d: '1/(1+x^2)', ft: '\\ATG x', dt: '\\dfrac{1}{1+x^{2}}' },
        { f: 'arctan(3x)', d: '3/(1+9x^2)', ft: '\\ATG 3x', st: '\\dfrac{1}{1+9x^{2}}\\cdot 3', dt: '\\dfrac{3}{1+9x^{2}}' },
      ],
    },
    {
      g: 'inv', id: 'acot', f: 'arccot(#)', d: '-1/(1+#^2)', ft: '\\ACTG #', dt: '-\\dfrac{1}{1+#^{2}}', k: 'arcctg arccot арккотангенс arccotangent arkkotangens',
      about: A(
        ['Арккотангенс: производная — как у арктангенса, со знаком минус.', 'Когда в формуле $\\ACTG x$.', 'Так как $\\ACTG x = \\frac{\\pi}{2} - \\ATG x$, знак производной меняется.'],
        ['The arccotangent: the derivative is like that of the arctangent, with a minus sign.', 'When the formula has $\\ACTG x$.', 'Since $\\ACTG x = \\frac{\\pi}{2} - \\ATG x$, the sign of the derivative changes.'],
        ['Arkkotangens: hosilasi — arktangensnikidek, minus ishorali.', 'Formulada $\\ACTG x$ bo‘lganda.', '$\\ACTG x = \\frac{\\pi}{2} - \\ATG x$ bo‘lgani uchun hosilaning ishorasi o‘zgaradi.'],
      ),
      ex: [
        { f: 'arccot(x)', d: '-1/(1+x^2)', ft: '\\ACTG x', dt: '-\\dfrac{1}{1+x^{2}}' },
        { f: 'arccot(x^2)', d: '-2x/(1+x^4)', ft: '\\ACTG x^{2}', st: '-\\dfrac{1}{1+x^{4}}\\cdot 2x', dt: '-\\dfrac{2x}{1+x^{4}}' },
      ],
    },

    /* ---------------- гиперболические и функции машинного обучения ---------------- */
    {
      g: 'hyp', id: 'sinh', f: 'sinh(#)', d: 'cosh(#)', ft: '\\SH #', dt: '\\CH #', k: 'sh sinh гиперболический синус hyperbolic sine giperbolik',
      about: A(
        ['Гиперболический синус $\\SH x = \\frac{e^x - e^{-x}}{2}$; его производная — $\\CH x$.', 'Когда в формуле $\\SH x$ или разность экспонент $\\frac{e^x - e^{-x}}{2}$.', 'Дифференцируйте обе экспоненты: $\\frac{e^x + e^{-x}}{2} = \\CH x$. В отличие от $\\sin$, знак не меняется.'],
        ['The hyperbolic sine $\\SH x = \\frac{e^x - e^{-x}}{2}$; its derivative is $\\CH x$.', 'When the formula has $\\SH x$ or the difference of exponentials $\\frac{e^x - e^{-x}}{2}$.', 'Differentiate both exponentials: $\\frac{e^x + e^{-x}}{2} = \\CH x$. Unlike $\\sin$, no sign changes.'],
        ['Giperbolik sinus $\\SH x = \\frac{e^x - e^{-x}}{2}$; hosilasi — $\\CH x$.', 'Formulada $\\SH x$ yoki $\\frac{e^x - e^{-x}}{2}$ eksponentalar ayirmasi bo‘lganda.', 'Ikkala eksponentani differensiallang: $\\frac{e^x + e^{-x}}{2} = \\CH x$. $\\sin$ dan farqli, ishora o‘zgarmaydi.'],
      ),
      ex: [
        { f: 'sinh(x)', d: 'cosh(x)', ft: '\\SH x', dt: '\\CH x' },
        { f: 'sinh(2x)', d: '2cosh(2x)', ft: '\\SH 2x', st: '\\CH 2x\\cdot 2', dt: '2\\CH 2x' },
      ],
    },
    {
      g: 'hyp', id: 'cosh', f: 'cosh(#)', d: 'sinh(#)', ft: '\\CH #', dt: '\\SH #', k: 'ch cosh гиперболический косинус hyperbolic cosine giperbolik',
      about: A(
        ['Гиперболический косинус $\\CH x = \\frac{e^x + e^{-x}}{2}$; его производная — $\\SH x$, без минуса.', 'Когда в формуле $\\CH x$ (цепная линия, форма провисшего провода).', 'Дифференцируйте обе экспоненты: $\\frac{e^x - e^{-x}}{2} = \\SH x$.'],
        ['The hyperbolic cosine $\\CH x = \\frac{e^x + e^{-x}}{2}$; its derivative is $\\SH x$, with no minus.', 'When the formula has $\\CH x$ (the catenary, the shape of a hanging cable).', 'Differentiate both exponentials: $\\frac{e^x - e^{-x}}{2} = \\SH x$.'],
        ['Giperbolik kosinus $\\CH x = \\frac{e^x + e^{-x}}{2}$; hosilasi — $\\SH x$, minussiz.', 'Formulada $\\CH x$ bo‘lganda (zanjir chizig‘i, osilib turgan simning shakli).', 'Ikkala eksponentani differensiallang: $\\frac{e^x - e^{-x}}{2} = \\SH x$.'],
      ),
      ex: [
        { f: 'cosh(x)', d: 'sinh(x)', ft: '\\CH x', dt: '\\SH x' },
        { f: 'cosh(x^2)', d: '2x*sinh(x^2)', ft: '\\CH x^{2}', st: '\\SH x^{2}\\cdot 2x', dt: '2x\\SH x^{2}' },
      ],
    },
    {
      g: 'hyp', id: 'tanh', f: 'tanh(#)', d: '1/cosh(#)^2', ft: '\\TH #', dt: '\\dfrac{1}{\\CH^{2} #}', k: 'th tanh гиперболический тангенс hyperbolic tangent активация activation',
      about: A(
        ['Гиперболический тангенс: производная $\\frac{1}{\\CH^2 x} = 1 - \\TH^2 x$.', 'Когда в формуле $\\TH x$ — например, функция активации нейрона.', 'Удобная запись через саму функцию: если $y = \\TH x$, то $y\' = 1 - y^2$; так считают градиент в нейросетях.'],
        ['The hyperbolic tangent: its derivative is $\\frac{1}{\\CH^2 x} = 1 - \\TH^2 x$.', 'When the formula has $\\TH x$, for example, a neuron’s activation function.', 'Handy in terms of the function itself: if $y = \\TH x$, then $y\' = 1 - y^2$; this is how the gradient is computed in neural networks.'],
        ['Giperbolik tangens: hosilasi $\\frac{1}{\\CH^2 x} = 1 - \\TH^2 x$.', 'Formulada $\\TH x$ bo‘lganda — masalan, neyronning faollashtirish funksiyasi.', 'Funksiyaning o‘zi orqali qulay yozuv: $y = \\TH x$ bo‘lsa, $y\' = 1 - y^2$; neyron tarmoqlarda gradiyent shunday hisoblanadi.'],
      ),
      ex: [
        { f: 'tanh(x)', d: '1-tanh(x)^2', ft: '\\TH x', dt: '1 - \\TH^{2} x' },
        { f: 'tanh(3x)', d: '3/cosh(3x)^2', ft: '\\TH 3x', st: '\\dfrac{1}{\\CH^{2} 3x}\\cdot 3', dt: '\\dfrac{3}{\\CH^{2} 3x}' },
      ],
    },
    {
      g: 'hyp', id: 'sigma', f: 'sigma(#)', d: 'sigma(#)*(1-sigma(#))', ft: '\\sigma(#)', dt: '\\sigma(#)\\bigl(1-\\sigma(#)\\bigr)', k: 'sigma сигмоида sigmoid sigmoida логистическая logistic активация activation',
      about: A(
        ['Сигмоида $\\sigma(x) = \\frac{1}{1+e^{-x}}$: производная $\\sigma(x)\\bigl(1-\\sigma(x)\\bigr)$.', 'Когда в формуле сигмоида: логистическая регрессия, выход нейрона, вероятность класса.', 'Производная выражается через саму сигмоиду: посчитали $\\sigma$ — сразу знаете и наклон. Наибольший он в нуле: $\\sigma\'(0) = \\tfrac14$.'],
        ['The sigmoid $\\sigma(x) = \\frac{1}{1+e^{-x}}$: its derivative is $\\sigma(x)\\bigl(1-\\sigma(x)\\bigr)$.', 'When the formula has a sigmoid: logistic regression, a neuron’s output, a class probability.', 'The derivative is expressed through the sigmoid itself: once you have $\\sigma$, you know the slope. It is largest at zero: $\\sigma\'(0) = \\tfrac14$.'],
        ['Sigmoida $\\sigma(x) = \\frac{1}{1+e^{-x}}$: hosilasi $\\sigma(x)\\bigl(1-\\sigma(x)\\bigr)$.', 'Formulada sigmoida bo‘lganda: logistik regressiya, neyron chiqishi, sinf ehtimoli.', 'Hosila sigmoidaning o‘zi orqali ifodalanadi: $\\sigma$ ni hisoblasangiz, qiyalikni ham bilasiz. U nolda eng katta: $\\sigma\'(0) = \\tfrac14$.'],
      ),
      ex: [
        { f: 'sigma(x)', d: 'sigma(x)*(1-sigma(x))', ft: '\\sigma(x)', dt: '\\sigma(x)\\bigl(1-\\sigma(x)\\bigr)' },
        { f: 'sigma(2x+1)', d: '2sigma(2x+1)*(1-sigma(2x+1))', ft: '\\sigma(2x+1)', st: '\\sigma(2x+1)\\bigl(1-\\sigma(2x+1)\\bigr)\\cdot 2', dt: '2\\sigma(2x+1)\\bigl(1-\\sigma(2x+1)\\bigr)' },
      ],
    },
    {
      g: 'hyp', id: 'softplus', f: 'ln(1+e^#)', d: 'sigma(#)', ft: '\\ln(1+e^{#})', dt: '\\sigma(#)', k: 'softplus софтплюс relu активация activation',
      about: A(
        ['Softplus $\\ln(1+e^x)$ — гладкий вариант ReLU; его производная — сигмоида.', 'Когда в формуле $\\ln(1+e^x)$: функция активации, логистическая функция потерь.', 'По цепному правилу $\\frac{1}{1+e^x}\\cdot e^x = \\frac{1}{1+e^{-x}} = \\sigma(x)$.'],
        ['Softplus $\\ln(1+e^x)$ is a smooth version of ReLU; its derivative is the sigmoid.', 'When the formula has $\\ln(1+e^x)$: an activation function, the logistic loss.', 'By the chain rule $\\frac{1}{1+e^x}\\cdot e^x = \\frac{1}{1+e^{-x}} = \\sigma(x)$.'],
        ['Softplus $\\ln(1+e^x)$ — ReLU ning silliq varianti; hosilasi — sigmoida.', 'Formulada $\\ln(1+e^x)$ bo‘lganda: faollashtirish funksiyasi, logistik yo‘qotish funksiyasi.', 'Zanjir qoidasi bo‘yicha $\\frac{1}{1+e^x}\\cdot e^x = \\frac{1}{1+e^{-x}} = \\sigma(x)$.'],
      ),
      ex: [
        { f: 'ln(1+e^x)', d: 'sigma(x)', ft: '\\ln(1+e^{x})', st: '\\dfrac{e^{x}}{1+e^{x}}', dt: '\\sigma(x)' },
        { f: 'ln(1+e^(-x))', d: '-sigma(-x)', ft: '\\ln(1+e^{-x})', st: '\\dfrac{e^{-x}}{1+e^{-x}}\\cdot(-1)', dt: '-\\sigma(-x)' },
      ],
    },
  ];

  /* ---------------- правила дифференцирования ---------------- */
  const rules = [
    {
      id: 'const', t: "(C\\,u)' = C\\,u'",
      name: A('Постоянный множитель', 'Constant factor', 'O‘zgarmas ko‘paytuvchi'),
      about: A(
        ['Постоянный множитель выносится за знак производной.', 'Когда функция умножена на число: $5x^3$, $-2\\sin x$, $\\frac{x^2}{3}$.', 'Оставьте число как есть и умножьте его на производную остального. Делить на число — то же, что умножать на $\\frac1C$.'],
        ['A constant factor comes out of the derivative.', 'When a function is multiplied by a number: $5x^3$, $-2\\sin x$, $\\frac{x^2}{3}$.', 'Keep the number as it is and multiply it by the derivative of the rest. Dividing by a number is multiplying by $\\frac1C$.'],
        ['O‘zgarmas ko‘paytuvchi hosila belgisidan tashqariga chiqariladi.', 'Funksiya songa ko‘paytirilganda: $5x^3$, $-2\\sin x$, $\\frac{x^2}{3}$.', 'Sonni o‘zgarishsiz qoldiring va qolganining hosilasiga ko‘paytiring. Songa bo‘lish — $\\frac1C$ ga ko‘paytirish bilan bir xil.'],
      ),
      ex: [
        { f: '5x^3', d: '15x^2', ft: '5x^{3}', st: '5\\cdot 3x^{2}', dt: '15x^{2}' },
        { f: '-2sin(x)', d: '-2cos(x)', ft: '-2\\sin x', dt: '-2\\cos x' },
        { f: 'x^2/3', d: '2x/3', ft: '\\dfrac{x^{2}}{3}', st: '\\dfrac13\\cdot 2x', dt: '\\dfrac{2x}{3}' },
      ],
    },
    {
      id: 'sum', t: "(u \\pm v)' = u' \\pm v'",
      name: A('Сумма и разность', 'Sum and difference', 'Yig‘indi va ayirma'),
      about: A(
        ['Производная суммы (разности) — сумма (разность) производных.', 'Когда функция — несколько слагаемых: многочлен, $x^2 + \\sin x$, $e^x - \\ln x$.', 'Дифференцируйте каждое слагаемое отдельно и сохраните знаки между ними.'],
        ['The derivative of a sum (difference) is the sum (difference) of the derivatives.', 'When a function is several terms: a polynomial, $x^2 + \\sin x$, $e^x - \\ln x$.', 'Differentiate each term separately and keep the signs between them.'],
        ['Yig‘indining (ayirmaning) hosilasi — hosilalar yig‘indisi (ayirmasi).', 'Funksiya bir nechta qo‘shiluvchidan iborat bo‘lganda: ko‘phad, $x^2 + \\sin x$, $e^x - \\ln x$.', 'Har bir qo‘shiluvchini alohida differensiallang va ular orasidagi ishoralarni saqlang.'],
      ),
      ex: [
        { f: 'x^2+sin(x)', d: '2x+cos(x)', ft: 'x^{2}+\\sin x', dt: '2x+\\cos x' },
        { f: 'e^x-ln(x)', d: 'e^x-1/x', ft: 'e^{x}-\\ln x', dt: 'e^{x}-\\dfrac{1}{x}' },
        { f: 'x^3-4x+7', d: '3x^2-4', ft: 'x^{3}-4x+7', st: '3x^{2}-4+0', dt: '3x^{2}-4' },
      ],
    },
    {
      id: 'lin', t: "(a\\,u + b\\,v)' = a\\,u' + b\\,v'",
      name: A('Линейная комбинация', 'Linear combination', 'Chiziqli kombinatsiya'),
      about: A(
        ['Два предыдущих правила вместе: производная — линейная операция.', 'Когда функция — сумма слагаемых с числовыми множителями: $3x^2 - 5\\cos x$, функции потерь со весами.', 'Числа остаются, каждое слагаемое дифференцируется отдельно.'],
        ['The two previous rules together: the derivative is a linear operation.', 'When a function is a sum of terms with number factors: $3x^2 - 5\\cos x$, weighted loss functions.', 'The numbers stay, and each term is differentiated separately.'],
        ['Oldingi ikki qoida birgalikda: hosila — chiziqli amal.', 'Funksiya sonli ko‘paytuvchili qo‘shiluvchilar yig‘indisi bo‘lganda: $3x^2 - 5\\cos x$, vaznli yo‘qotish funksiyalari.', 'Sonlar qoladi, har bir qo‘shiluvchi alohida differensiallanadi.'],
      ),
      ex: [
        { f: '3x^2-5cos(x)', d: '6x+5sin(x)', ft: '3x^{2}-5\\cos x', st: '3\\cdot 2x - 5\\cdot(-\\sin x)', dt: '6x+5\\sin x' },
        { f: '2e^x+4sqrt(x)', d: '2e^x+2/sqrt(x)', ft: '2e^{x}+4\\sqrt{x}', st: '2e^{x} + 4\\cdot\\dfrac{1}{2\\sqrt{x}}', dt: '2e^{x}+\\dfrac{2}{\\sqrt{x}}' },
      ],
    },
    {
      id: 'prod', t: "(u\\,v)' = u'\\,v + u\\,v'",
      name: A('Произведение', 'Product', 'Ko‘paytma'),
      about: A(
        ['Правило Лейбница: производная произведения — не произведение производных!', 'Когда переменная есть в обоих множителях: $x^2\\sin x$, $x e^x$, $x\\ln x$. Если один множитель — число, хватит правила постоянного множителя.', 'По очереди дифференцируйте один множитель, не трогая другой, и сложите: $u\'v + uv\'$.'],
        ['The Leibniz rule: the derivative of a product is not the product of the derivatives!', 'When the variable is in both factors: $x^2\\sin x$, $x e^x$, $x\\ln x$. If one factor is a number, the constant factor rule is enough.', 'Differentiate one factor at a time, leaving the other untouched, and add: $u\'v + uv\'$.'],
        ['Leybnits qoidasi: ko‘paytmaning hosilasi — hosilalar ko‘paytmasi emas!', 'O‘zgaruvchi ikkala ko‘paytuvchida bo‘lganda: $x^2\\sin x$, $x e^x$, $x\\ln x$. Bitta ko‘paytuvchi son bo‘lsa, o‘zgarmas ko‘paytuvchi qoidasi yetarli.', 'Navbat bilan bitta ko‘paytuvchini differensiallang, ikkinchisiga tegmang, va qo‘shing: $u\'v + uv\'$.'],
      ),
      ex: [
        { f: 'x^2*sin(x)', d: '2x*sin(x)+x^2*cos(x)', ft: 'x^{2}\\sin x', dt: '2x\\sin x + x^{2}\\cos x' },
        { f: 'x*e^x', d: 'e^x+x*e^x', ft: 'x e^{x}', st: '1\\cdot e^{x} + x e^{x}', dt: '(x+1)e^{x}' },
        { f: 'x*ln(x)', d: 'ln(x)+1', ft: 'x\\ln x', st: '1\\cdot\\ln x + x\\cdot\\dfrac{1}{x}', dt: '\\ln x + 1' },
      ],
    },
    {
      id: 'prod3', t: "(u\\,v\\,w)' = u'\\,v\\,w + u\\,v'\\,w + u\\,v\\,w'",
      name: A('Произведение трёх множителей', 'Product of three factors', 'Uch ko‘paytuvchi ko‘paytmasi'),
      about: A(
        ['Правило произведения для трёх множителей: столько слагаемых, сколько множителей.', 'Когда переменная есть в трёх множителях: $x e^x \\sin x$.', 'В каждом слагаемом дифференцируется ровно один множитель, остальные переписываются как есть.'],
        ['The product rule for three factors: as many terms as factors.', 'When the variable is in three factors: $x e^x \\sin x$.', 'In each term exactly one factor is differentiated, and the others are copied as they are.'],
        ['Uch ko‘paytuvchi uchun ko‘paytma qoidasi: qo‘shiluvchilar soni ko‘paytuvchilar soniga teng.', 'O‘zgaruvchi uchta ko‘paytuvchida bo‘lganda: $x e^x \\sin x$.', 'Har bir qo‘shiluvchida faqat bitta ko‘paytuvchi differensiallanadi, qolganlari o‘zgarishsiz yoziladi.'],
      ),
      ex: [
        { f: 'x*e^x*sin(x)', d: 'e^x*sin(x)+x*e^x*sin(x)+x*e^x*cos(x)', ft: 'x e^{x}\\sin x', dt: 'e^{x}\\sin x + x e^{x}\\sin x + x e^{x}\\cos x' },
        { f: 'x^2*cos(x)*ln(x)', d: '2x*cos(x)*ln(x)-x^2*sin(x)*ln(x)+x*cos(x)', ft: 'x^{2}\\cos x\\ln x', st: '2x\\cos x\\ln x - x^{2}\\sin x\\ln x + x^{2}\\cos x\\cdot\\dfrac1x', dt: '2x\\cos x\\ln x - x^{2}\\sin x\\ln x + x\\cos x' },
      ],
    },
    {
      id: 'quot', t: "\\left(\\dfrac{u}{v}\\right)' = \\dfrac{u'\\,v - u\\,v'}{v^{2}}",
      name: A('Частное', 'Quotient', 'Bo‘linma'),
      about: A(
        ['Производная дроби: в числителе «производная верха на низ минус верх на производную низа», в знаменателе — квадрат низа.', 'Когда переменная есть и в числителе, и в знаменателе: $\\frac{x}{x+1}$, $\\frac{\\sin x}{x}$. Если в числителе число — проще $(C/v)\' $ ниже.', 'Порядок в числителе важен: начинайте с $u\'v$, затем минус $uv\'$. Знаменатель $v \\ne 0$.'],
        ['The derivative of a fraction: the numerator is “derivative of top times bottom minus top times derivative of bottom”, the denominator is the bottom squared.', 'When the variable is in both the numerator and the denominator: $\\frac{x}{x+1}$, $\\frac{\\sin x}{x}$. If the numerator is a number, $(C/v)\'$ below is simpler.', 'The order in the numerator matters: start with $u\'v$, then minus $uv\'$. The denominator $v \\ne 0$.'],
        ['Kasrning hosilasi: suratda «yuqorining hosilasi pastga ko‘paytirilgan minus yuqori pastning hosilasiga ko‘paytirilgan», maxrajda — pastning kvadrati.', 'O‘zgaruvchi suratda ham, maxrajda ham bo‘lganda: $\\frac{x}{x+1}$, $\\frac{\\sin x}{x}$. Suratda son bo‘lsa, quyidagi $(C/v)\'$ osonroq.', 'Suratdagi tartib muhim: $u\'v$ dan boshlang, keyin minus $uv\'$. Maxraj $v \\ne 0$.'],
      ),
      ex: [
        { f: 'x/(x+1)', d: '1/(x+1)^2', ft: '\\dfrac{x}{x+1}', st: '\\dfrac{1\\cdot(x+1) - x\\cdot 1}{(x+1)^{2}}', dt: '\\dfrac{1}{(x+1)^{2}}' },
        { f: 'sin(x)/x', d: '(x*cos(x)-sin(x))/x^2', ft: '\\dfrac{\\sin x}{x}', dt: '\\dfrac{x\\cos x - \\sin x}{x^{2}}' },
        { f: '(x^2+1)/(x-1)', d: '(x^2-2x-1)/(x-1)^2', ft: '\\dfrac{x^{2}+1}{x-1}', st: '\\dfrac{2x(x-1) - (x^{2}+1)}{(x-1)^{2}}', dt: '\\dfrac{x^{2}-2x-1}{(x-1)^{2}}' },
      ],
    },
    {
      id: 'recip', t: "\\left(\\dfrac{C}{v}\\right)' = -\\dfrac{C\\,v'}{v^{2}}",
      name: A('Число, делённое на функцию', 'A number divided by a function', 'Funksiyaga bo‘lingan son'),
      about: A(
        ['Частный случай частного: в числителе постоянная.', 'Когда переменная только в знаменателе: $\\frac{3}{x^2+1}$, $\\frac{1}{\\cos x}$.', 'Минус, число, производная знаменателя — и делим на квадрат знаменателя. Это быстрее полного правила частного.'],
        ['A special case of the quotient: the numerator is a constant.', 'When the variable is only in the denominator: $\\frac{3}{x^2+1}$, $\\frac{1}{\\cos x}$.', 'Minus, the number, the derivative of the denominator, all divided by the denominator squared. This is faster than the full quotient rule.'],
        ['Bo‘linmaning xususiy holi: suratda o‘zgarmas.', 'O‘zgaruvchi faqat maxrajda bo‘lganda: $\\frac{3}{x^2+1}$, $\\frac{1}{\\cos x}$.', 'Minus, son, maxrajning hosilasi — va maxrajning kvadratiga bo‘lamiz. Bu to‘liq bo‘linma qoidasidan tezroq.'],
      ),
      ex: [
        { f: '3/(x^2+1)', d: '-6x/(x^2+1)^2', ft: '\\dfrac{3}{x^{2}+1}', st: '-\\dfrac{3\\cdot 2x}{(x^{2}+1)^{2}}', dt: '-\\dfrac{6x}{(x^{2}+1)^{2}}' },
        { f: '1/(e^x+1)', d: '-e^x/(e^x+1)^2', ft: '\\dfrac{1}{e^{x}+1}', dt: '-\\dfrac{e^{x}}{(e^{x}+1)^{2}}' },
      ],
    },
    {
      id: 'chain', t: "\\bigl(f(g(#))\\bigr)' = f'\\bigl(g(#)\\bigr)\\cdot g'(#)",
      name: A('Цепное правило', 'Chain rule', 'Zanjir qoidasi'),
      about: A(
        ['Производная сложной функции: производная внешней функции (по внутренней) на производную внутренней.', 'Когда одна функция вложена в другую: $\\sin 3x$, $e^{x^2}$, $(2x+1)^5$, $\\ln\\cos x$. Это главное правило этого тренажёра.', 'Найдите, что вычисляется последним (внешнее звено), продифференцируйте его, не трогая содержимое, и умножьте на производную внутреннего; для длинной цепочки — звено за звеном.'],
        ['The derivative of a composite function: the derivative of the outer function (with respect to the inner one) times the derivative of the inner one.', 'When one function is nested in another: $\\sin 3x$, $e^{x^2}$, $(2x+1)^5$, $\\ln\\cos x$. This is the main rule of this practice page.', 'Find what is computed last (the outer link), differentiate it without touching what is inside, and multiply by the derivative of the inner part; for a long chain, link by link.'],
        ['Murakkab funksiyaning hosilasi: tashqi funksiyaning (ichki bo‘yicha) hosilasi ichkisining hosilasiga ko‘paytiriladi.', 'Bir funksiya boshqasining ichida bo‘lganda: $\\sin 3x$, $e^{x^2}$, $(2x+1)^5$, $\\ln\\cos x$. Bu mashqning asosiy qoidasi.', 'Oxirida nima hisoblanishini toping (tashqi bo‘g‘in), ichiga tegmasdan uni differensiallang va ichkisining hosilasiga ko‘paytiring; uzun zanjirda — bo‘g‘inma-bo‘g‘in.'],
      ),
      ex: [
        { f: '(2x+1)^5', d: '10(2x+1)^4', ft: '(2x+1)^{5}', st: '5(2x+1)^{4}\\cdot 2', dt: '10(2x+1)^{4}' },
        { f: 'e^(x^2)', d: '2x*e^(x^2)', ft: 'e^{x^{2}}', st: 'e^{x^{2}}\\cdot 2x', dt: '2x e^{x^{2}}' },
        { f: 'ln(cos(x))', d: '-tan(x)', ft: '\\ln\\cos x', st: '\\dfrac{1}{\\cos x}\\cdot(-\\sin x)', dt: '-\\TG x' },
      ],
    },
    {
      id: 'powu', t: "\\bigl(u^{n}\\bigr)' = n\\,u^{n-1}\\,u'",
      name: A('Степень функции', 'Power of a function', 'Funksiya darajasi'),
      about: A(
        ['Цепное правило для степени: как для $x^n$, но ещё множитель $u\'$.', 'Когда в степень возводится выражение: $(x^2+1)^3$, $\\sin^2 x$, $\\sqrt{1-x^2}$.', 'Показатель — вперёд, степень на 1 меньше, содержимое скобки не меняется, и всё умножается на производную содержимого.'],
        ['The chain rule for a power: like for $x^n$, but with an extra factor $u\'$.', 'When an expression is raised to a power: $(x^2+1)^3$, $\\sin^2 x$, $\\sqrt{1-x^2}$.', 'The exponent goes in front, the power drops by 1, what is in the brackets stays, and everything is multiplied by the derivative of what is inside.'],
        ['Daraja uchun zanjir qoidasi: $x^n$ dagidek, lekin yana $u\'$ ko‘paytuvchi.', 'Ifoda darajaga ko‘tarilganda: $(x^2+1)^3$, $\\sin^2 x$, $\\sqrt{1-x^2}$.', 'Ko‘rsatkich — oldinga, daraja 1 ga kamroq, qavs ichi o‘zgarmaydi, va hammasi qavs ichining hosilasiga ko‘paytiriladi.'],
      ),
      ex: [
        { f: '(x^2+1)^3', d: '6x(x^2+1)^2', ft: '(x^{2}+1)^{3}', st: '3(x^{2}+1)^{2}\\cdot 2x', dt: '6x(x^{2}+1)^{2}' },
        { f: 'sin(x)^2', d: '2sin(x)*cos(x)', ft: '\\sin^{2} x', st: '2\\sin x\\cdot\\cos x', dt: '\\sin 2x' },
        { f: 'sqrt(1-x^2)', d: '-x/sqrt(1-x^2)', ft: '\\sqrt{1-x^{2}}', st: '\\tfrac12(1-x^{2})^{-1/2}\\cdot(-2x)', dt: '-\\dfrac{x}{\\sqrt{1-x^{2}}}' },
      ],
    },
    {
      id: 'expu', t: "\\bigl(e^{u}\\bigr)' = e^{u}\\,u'",
      name: A('Экспонента от функции', 'Exponential of a function', 'Funksiyadan eksponenta'),
      about: A(
        ['Цепное правило для экспоненты: она сама остаётся, добавляется производная показателя.', 'Когда в показателе $e$ стоит выражение: $e^{3x}$, $e^{-x^2}$, $e^{\\sin x}$.', 'Перепишите $e^{u}$ без изменений и умножьте на $u\'$. Для $a^{u}$ — ещё множитель $\\ln a$.'],
        ['The chain rule for the exponential: it stays as it is, and the derivative of the exponent is added.', 'When the exponent of $e$ is an expression: $e^{3x}$, $e^{-x^2}$, $e^{\\sin x}$.', 'Copy $e^{u}$ unchanged and multiply by $u\'$. For $a^{u}$, add the factor $\\ln a$ too.'],
        ['Eksponenta uchun zanjir qoidasi: uning o‘zi qoladi, ko‘rsatkichning hosilasi qo‘shiladi.', '$e$ ning ko‘rsatkichida ifoda bo‘lganda: $e^{3x}$, $e^{-x^2}$, $e^{\\sin x}$.', '$e^{u}$ ni o‘zgarishsiz yozing va $u\'$ ga ko‘paytiring. $a^{u}$ uchun yana $\\ln a$ ko‘paytuvchi.'],
      ),
      ex: [
        { f: 'e^(-x^2)', d: '-2x*e^(-x^2)', ft: 'e^{-x^{2}}', st: 'e^{-x^{2}}\\cdot(-2x)', dt: '-2x e^{-x^{2}}' },
        { f: 'e^(sin(x))', d: 'cos(x)*e^(sin(x))', ft: 'e^{\\sin x}', st: 'e^{\\sin x}\\cdot\\cos x', dt: '\\cos x\\, e^{\\sin x}' },
      ],
    },
    {
      id: 'lnu', t: "\\bigl(\\ln u\\bigr)' = \\dfrac{u'}{u}",
      name: A('Логарифм от функции', 'Logarithm of a function', 'Funksiyadan logarifm'),
      about: A(
        ['Цепное правило для логарифма: производная содержимого, делённая на само содержимое.', 'Когда под логарифмом выражение: $\\ln(x^2+1)$, $\\ln\\sin x$, логарифм правдоподобия.', 'В числитель — производная того, что под логарифмом, в знаменатель — оно само.'],
        ['The chain rule for the logarithm: the derivative of what is inside divided by what is inside.', 'When there is an expression under the logarithm: $\\ln(x^2+1)$, $\\ln\\sin x$, the log-likelihood.', 'Put the derivative of what is under the logarithm in the numerator and the expression itself in the denominator.'],
        ['Logarifm uchun zanjir qoidasi: ichidagining hosilasi ichidagining o‘ziga bo‘linadi.', 'Logarifm ostida ifoda bo‘lganda: $\\ln(x^2+1)$, $\\ln\\sin x$, haqiqatga o‘xshashlik logarifmi.', 'Suratga — logarifm ostidagining hosilasi, maxrajga — uning o‘zi.'],
      ),
      ex: [
        { f: 'ln(sin(x))', d: 'cos(x)/sin(x)', ft: '\\ln\\sin x', st: '\\dfrac{\\cos x}{\\sin x}', dt: '\\CTG x' },
        { f: 'ln(x^2+4x)', d: '(2x+4)/(x^2+4x)', ft: '\\ln(x^{2}+4x)', dt: '\\dfrac{2x+4}{x^{2}+4x}' },
      ],
    },
    {
      id: 'uv', t: "\\bigl(u^{v}\\bigr)' = u^{v}\\Bigl(v'\\ln u + \\dfrac{v\\,u'}{u}\\Bigr)",
      name: A('Степенно-показательная функция', 'A function to the power of a function', 'Darajali-ko‘rsatkichli funksiya'),
      about: A(
        ['Переменная и в основании, и в показателе — ни $x^n$, ни $a^x$ здесь не подходят.', 'Когда функция вида $x^x$, $x^{\\sin x}$, $(\\ln x)^x$; при $u > 0$.', 'Логарифмическое дифференцирование: $u^v = e^{v\\ln u}$, дальше — экспонента от функции и правило произведения.'],
        ['The variable is in both the base and the exponent, so neither $x^n$ nor $a^x$ fits.', 'For functions like $x^x$, $x^{\\sin x}$, $(\\ln x)^x$; for $u > 0$.', 'Logarithmic differentiation: $u^v = e^{v\\ln u}$, then the exponential of a function and the product rule.'],
        ['O‘zgaruvchi asosda ham, ko‘rsatkichda ham — bu yerda $x^n$ ham, $a^x$ ham to‘g‘ri kelmaydi.', '$x^x$, $x^{\\sin x}$, $(\\ln x)^x$ kabi funksiyalar uchun; $u > 0$ da.', 'Logarifmik differensiallash: $u^v = e^{v\\ln u}$, keyin funksiyadan eksponenta va ko‘paytma qoidasi.'],
      ),
      ex: [
        { f: 'x^x', d: 'x^x*(ln(x)+1)', ft: 'x^{x} = e^{x\\ln x}', st: 'e^{x\\ln x}\\cdot(\\ln x + 1)', dt: 'x^{x}(\\ln x + 1)' },
        { f: 'x^sin(x)', d: 'x^sin(x)*(cos(x)*ln(x)+sin(x)/x)', ft: 'x^{\\sin x}', dt: 'x^{\\sin x}\\Bigl(\\cos x\\ln x + \\dfrac{\\sin x}{x}\\Bigr)' },
      ],
    },
    {
      id: 'inverse', t: "\\bigl(f^{-1}\\bigr)'(y) = \\dfrac{1}{f'(#)},\\quad y = f(#)",
      name: A('Обратная функция', 'Inverse function', 'Teskari funksiya'),
      about: A(
        ['Производная обратной функции — обратная величина к производной исходной.', 'Когда функция задана как обратная к известной: $\\ln$ к $e^x$, $\\arcsin$ к $\\sin$, $\\sqrt{x}$ к $x^2$. Так выводятся строки таблицы для обратных функций.', 'Найдите $f\'$ в точке $x$, где $f(x) = y$, переверните дробь и выразите ответ через $y$. Нужно $f\' \\ne 0$.'],
        ['The derivative of an inverse function is the reciprocal of the derivative of the original one.', 'When a function is defined as the inverse of a known one: $\\ln$ of $e^x$, $\\arcsin$ of $\\sin$, $\\sqrt{x}$ of $x^2$. This is how the table rows for inverse functions are derived.', 'Find $f\'$ at the point $x$ where $f(x) = y$, flip the fraction and express the answer in terms of $y$. You need $f\' \\ne 0$.'],
        ['Teskari funksiyaning hosilasi — dastlabki funksiya hosilasiga teskari miqdor.', 'Funksiya ma’lum funksiyaga teskari sifatida berilganda: $e^x$ ga $\\ln$, $\\sin$ ga $\\arcsin$, $x^2$ ga $\\sqrt{x}$. Jadvaldagi teskari funksiyalar qatorlari shunday chiqariladi.', '$f(x) = y$ bo‘lgan $x$ nuqtada $f\'$ ni toping, kasrni ag‘daring va javobni $y$ orqali ifodalang. $f\' \\ne 0$ bo‘lishi kerak.'],
      ),
      ex: [
        { f: 'ln(x)', d: '1/x', ft: 'y = e^{t},\\ t = \\ln y', dl: "t'(y)", st: '\\dfrac{1}{e^{t}}', dt: '\\dfrac{1}{y}' },
        { f: 'sqrt(x)', d: '1/(2sqrt(x))', ft: 'y = t^{2},\\ t = \\sqrt{y}', dl: "t'(y)", st: '\\dfrac{1}{2t}', dt: '\\dfrac{1}{2\\sqrt{y}}' },
      ],
    },
    {
      id: 'partial', t: "\\dfrac{\\partial f}{\\partial x}\\Big|_{y\\ =\\ \\mathrm{const}}",
      name: A('Частная производная', 'Partial derivative', 'Xususiy hosila'),
      about: A(
        ['Производная по одной переменной, когда остальные считаются постоянными.', 'Когда у функции несколько переменных, а дифференцировать нужно по одной: $\\frac{\\partial}{\\partial x}$ — градиент, функции потерь по весам.', 'Все остальные буквы ведут себя как числа: множитель выносится, слагаемое без $x$ даёт 0; дальше — обычные правила.'],
        ['The derivative with respect to one variable, with the others treated as constants.', 'When a function has several variables and you differentiate with respect to one: $\\frac{\\partial}{\\partial x}$, the gradient, loss functions with respect to weights.', 'All other letters behave like numbers: a factor comes out, a term without $x$ gives 0; then the usual rules apply.'],
        ['Qolganlari o‘zgarmas deb hisoblanganda bitta o‘zgaruvchi bo‘yicha hosila.', 'Funksiyada bir nechta o‘zgaruvchi bo‘lib, bittasi bo‘yicha differensiallash kerak bo‘lganda: $\\frac{\\partial}{\\partial x}$, gradiyent, vaznlar bo‘yicha yo‘qotish funksiyalari.', 'Qolgan barcha harflar son kabi: ko‘paytuvchi chiqariladi, $x$ siz qo‘shiluvchi 0 beradi; keyin odatiy qoidalar.'],
      ),
      ex: [
        { f: 'x^2*y+y^3', d: '2x*y', ft: 'x^{2}y + y^{3}', st: '2x\\cdot y + 0', dt: '2xy', p: true, vars: ['x', 'y'] },
        { f: 'sin(x*y)', d: 'y*cos(x*y)', ft: '\\sin xy', st: '\\cos xy\\cdot y', dt: 'y\\cos xy', p: true, vars: ['x', 'y'] },
        { f: 'e^(w*x+b)', d: 'w*e^(w*x+b)', ft: 'e^{wx+b}', st: 'e^{wx+b}\\cdot w', dt: 'w\\,e^{wx+b}', p: true, vars: ['x', 'w', 'b'] },
      ],
    },
  ];

  /* ---------------- раздел страницы «Правила дифференцирования»: все правила кратко ----------------
   * Порядок — от простого к сложному, по группам briefGroups. Элемент: rule — id правила из rules (берутся его
   * формула t и название name) или свои t и name; note — суть правила и его ловушка одной-двумя фразами;
   * ex — 1–3 примера в формате примеров описания (тест сверяет d с численной производной f по wrt). */
  const briefGroups = [
    { id: 'lin', name: A('Константы, сумма, множитель', 'Constants, sums, factors', 'O‘zgarmaslar, yig‘indi, ko‘paytuvchi') },
    { id: 'prod', name: A('Произведение и частное', 'Products and quotients', 'Ko‘paytma va bo‘linma') },
    { id: 'chain', name: A('Сложная функция', 'Composite functions', 'Murakkab funksiya') },
    { id: 'multi', name: A('Несколько переменных', 'Several variables', 'Bir nechta o‘zgaruvchi') },
  ];
  const brief = [
    {
      id: 'cterm', g: 'lin', t: "(u + C)' = u'",
      name: A('Слагаемое-константа', 'Constant term', 'O‘zgarmas qo‘shiluvchi'),
      note: A(
        'Слагаемое без переменной при дифференцировании исчезает: число не меняется, его производная равна $0$.',
        'A term without the variable disappears when you differentiate: a number does not change, so its derivative is $0$.',
        'O‘zgaruvchisiz qo‘shiluvchi differensiallashda yo‘qoladi: son o‘zgarmaydi, uning hosilasi $0$ ga teng.'),
      ex: [{ f: 'x^2+5', d: '2x', ft: 'x^{2}+5', st: '2x + 0', dt: '2x' }],
    },
    {
      id: 'cfactor', g: 'lin', rule: 'const',
      note: A(
        'Множитель-константа выносится за знак производной, но не исчезает: ноль даёт только слагаемое-константа. $(a+5)\' = 1$, а $(5a)\' = 5$, ведь $5a = a+a+a+a+a$. Ноль от $b\' = 0$ в правиле произведения обнуляет только одно слагаемое: $(ab)\' = 1\cdot b + a\cdot 0 = b$.',
        'A constant factor comes out of the derivative but does not disappear: only a constant term gives zero. $(a+5)\' = 1$, but $(5a)\' = 5$, since $5a = a+a+a+a+a$. In the product rule the zero from $b\' = 0$ wipes out only one term: $(ab)\' = 1\cdot b + a\cdot 0 = b$.',
        'O‘zgarmas ko‘paytuvchi hosila belgisidan tashqariga chiqadi, lekin yo‘qolmaydi: nolni faqat o‘zgarmas qo‘shiluvchi beradi. $(a+5)\' = 1$, lekin $(5a)\' = 5$, chunki $5a = a+a+a+a+a$. Ko‘paytma qoidasida $b\' = 0$ dan kelgan nol faqat bitta qo‘shiluvchini nolga aylantiradi: $(ab)\' = 1\cdot b + a\cdot 0 = b$.'),
      ex: [
        { f: '5x^2', d: '10x', ft: '5x^{2}', st: '5\\cdot 2x', dt: '10x' },
        { f: 'a*b', d: 'b', ft: 'ab', st: '\\dfrac{\\partial a}{\\partial a}\\cdot b + a\\cdot\\dfrac{\\partial b}{\\partial a} = 1\\cdot b + a\\cdot 0', dt: 'b', p: true, vars: ['a', 'b'], wrt: 'a' },
        { f: 'a*b', d: 'a', ft: 'ab', st: 'a\\cdot 1', dt: 'a', p: true, vars: ['a', 'b'], wrt: 'b' },
      ],
    },
    {
      id: 'sum', g: 'lin', rule: 'sum',
      note: A(
        'Каждое слагаемое дифференцируется отдельно, знаки между слагаемыми сохраняются.',
        'Each term is differentiated separately, and the signs between the terms stay.',
        'Har bir qo‘shiluvchi alohida differensiallanadi, ular orasidagi ishoralar saqlanadi.'),
      ex: [{ f: 'x^3-4x+7', d: '3x^2-4', ft: 'x^{3}-4x+7', st: '3x^{2}-4+0', dt: '3x^{2}-4' }],
    },
    {
      id: 'lin', g: 'lin', rule: 'lin',
      note: A(
        'Два предыдущих правила вместе: производная — линейная операция. Поэтому производная средней потери — среднее производных потерь по объектам.',
        'The two previous rules together: the derivative is a linear operation. That is why the derivative of the mean loss is the mean of the per-example derivatives.',
        'Oldingi ikki qoida birgalikda: hosila — chiziqli amal. Shuning uchun o‘rtacha yo‘qotishning hosilasi — obyektlar bo‘yicha yo‘qotishlar hosilalarining o‘rtachasi.'),
      ex: [{ f: '3x^2-5cos(x)', d: '6x+5sin(x)', ft: '3x^{2}-5\\cos x', st: '3\\cdot 2x - 5\\cdot(-\\sin x)', dt: '6x+5\\sin x' }],
    },
    {
      id: 'prod', g: 'prod', rule: 'prod',
      note: A(
        'Производная произведения — не произведение производных: $(uv)\' \\ne u\'v\'$. Множители дифференцируются по очереди, второй в это время не трогается.',
        'The derivative of a product is not the product of the derivatives: $(uv)\' \\ne u\'v\'$. Differentiate one factor at a time and leave the other untouched.',
        'Ko‘paytmaning hosilasi — hosilalar ko‘paytmasi emas: $(uv)\' \\ne u\'v\'$. Ko‘paytuvchilar navbat bilan differensiallanadi, bu vaqtda ikkinchisiga tegilmaydi.'),
      ex: [{ f: 'x^2*sin(x)', d: '2x*sin(x)+x^2*cos(x)', ft: 'x^{2}\\sin x', st: '2x\\cdot\\sin x + x^{2}\\cdot\\cos x', dt: '2x\\sin x + x^{2}\\cos x' }],
    },
    {
      id: 'prod3', g: 'prod', rule: 'prod3',
      note: A(
        'Слагаемых столько, сколько множителей; в каждом дифференцируется ровно один множитель.',
        'There are as many terms as factors; in each term exactly one factor is differentiated.',
        'Qo‘shiluvchilar soni ko‘paytuvchilar soniga teng; har birida faqat bitta ko‘paytuvchi differensiallanadi.'),
      ex: [{ f: 'x*e^x*sin(x)', d: 'e^x*sin(x)+x*e^x*sin(x)+x*e^x*cos(x)', ft: 'x e^{x}\\sin x', dt: 'e^{x}\\sin x + x e^{x}\\sin x + x e^{x}\\cos x' }],
    },
    {
      id: 'quot', g: 'prod', rule: 'quot',
      note: A(
        'Порядок в числителе важен: сначала $u\'v$, потом минус $uv\'$. Знаменатель — квадрат прежнего, $v \\ne 0$.',
        'The order in the numerator matters: first $u\'v$, then minus $uv\'$. The denominator is the old one squared, $v \\ne 0$.',
        'Suratdagi tartib muhim: avval $u\'v$, keyin minus $uv\'$. Maxraj — avvalgisining kvadrati, $v \\ne 0$.'),
      ex: [{ f: 'sin(x)/x', d: '(x*cos(x)-sin(x))/x^2', ft: '\\dfrac{\\sin x}{x}', st: '\\dfrac{\\cos x\\cdot x - \\sin x\\cdot 1}{x^{2}}', dt: '\\dfrac{x\\cos x - \\sin x}{x^{2}}' }],
    },
    {
      id: 'recip', g: 'prod', rule: 'recip',
      note: A(
        'Частный случай частного: в числителе число. Так быстрее, чем по полному правилу.',
        'A special case of the quotient: the numerator is a number. This is faster than the full rule.',
        'Bo‘linmaning xususiy holi: suratda son. Bu to‘liq qoidadan tezroq.'),
      ex: [{ f: '3/(x^2+1)', d: '-6x/(x^2+1)^2', ft: '\\dfrac{3}{x^{2}+1}', st: '-\\dfrac{3\\cdot 2x}{(x^{2}+1)^{2}}', dt: '-\\dfrac{6x}{(x^{2}+1)^{2}}' }],
    },
    {
      id: 'chain', g: 'chain', rule: 'chain',
      note: A(
        'Производная внешней функции, взятая во внутренней, умножается на производную внутренней. Самая частая ошибка — забыть множитель $g\'$. Звеньев может быть сколько угодно: их производные перемножаются.',
        'The derivative of the outer function, taken at the inner one, is multiplied by the derivative of the inner one. The most common mistake is forgetting the factor $g\'$. There can be any number of links: their derivatives multiply.',
        'Tashqi funksiyaning ichkisida olingan hosilasi ichkisining hosilasiga ko‘paytiriladi. Eng ko‘p uchraydigan xato — $g\'$ ko‘paytuvchini unutish. Bo‘g‘inlar istalgancha bo‘lishi mumkin: ularning hosilalari ko‘paytiriladi.'),
      ex: [{ f: '(2x+1)^5', d: '10(2x+1)^4', ft: '(2x+1)^{5}', st: '5(2x+1)^{4}\\cdot 2', dt: '10(2x+1)^{4}' }],
    },
    {
      id: 'powu', g: 'chain', rule: 'powu',
      note: A(
        'Как $(x^n)\' = nx^{n-1}$, только с множителем $u\'$; корень — степень $\\tfrac12$.',
        'Like $(x^n)\' = nx^{n-1}$, but with the factor $u\'$; a square root is the power $\\tfrac12$.',
        '$(x^n)\' = nx^{n-1}$ kabi, faqat $u\'$ ko‘paytuvchi bilan; ildiz — $\\tfrac12$ daraja.'),
      ex: [{ f: 'sqrt(1-x^2)', d: '-x/sqrt(1-x^2)', ft: '\\sqrt{1-x^{2}}', st: '\\tfrac12(1-x^{2})^{-1/2}\\cdot(-2x)', dt: '-\\dfrac{x}{\\sqrt{1-x^{2}}}' }],
    },
    {
      id: 'expu', g: 'chain', rule: 'expu',
      note: A(
        'Экспонента переписывается без изменений и умножается на производную показателя. Для $a^u$ — ещё множитель $\\ln a$: $(a^u)\' = a^u \\ln a\\cdot u\'$.',
        'The exponential is copied unchanged and multiplied by the derivative of the exponent. For $a^u$ there is one more factor $\\ln a$: $(a^u)\' = a^u \\ln a\\cdot u\'$.',
        'Eksponenta o‘zgarishsiz yoziladi va ko‘rsatkichning hosilasiga ko‘paytiriladi. $a^u$ uchun yana $\\ln a$ ko‘paytuvchi: $(a^u)\' = a^u \\ln a\\cdot u\'$.'),
      ex: [
        { f: 'e^(-x^2)', d: '-2x*e^(-x^2)', ft: 'e^{-x^{2}}', st: 'e^{-x^{2}}\\cdot(-2x)', dt: '-2x e^{-x^{2}}' },
        { f: '2^(3x)', d: '3ln(2)*2^(3x)', ft: '2^{3x}', st: '2^{3x}\\ln 2\\cdot 3', dt: '3\\ln 2\\cdot 2^{3x}' },
      ],
    },
    {
      id: 'lnu', g: 'chain', rule: 'lnu',
      note: A(
        'Производная того, что под логарифмом, делённая на само это выражение; $u > 0$.',
        'The derivative of what is under the logarithm divided by that expression itself; $u > 0$.',
        'Logarifm ostidagi ifodaning hosilasi shu ifodaning o‘ziga bo‘linadi; $u > 0$.'),
      ex: [{ f: 'ln(x^2+1)', d: '2x/(x^2+1)', ft: '\\ln(x^{2}+1)', dt: '\\dfrac{2x}{x^{2}+1}' }],
    },
    {
      id: 'uv', g: 'chain', rule: 'uv',
      note: A(
        'Переменная и в основании, и в показателе: ни $(x^n)\'$, ни $(a^x)\'$ не подходят. Перепишите $u^v = e^{v\\ln u}$ и примените цепное правило и правило произведения.',
        'The variable is in both the base and the exponent, so neither $(x^n)\'$ nor $(a^x)\'$ fits. Rewrite $u^v = e^{v\\ln u}$ and apply the chain and product rules.',
        'O‘zgaruvchi asosda ham, ko‘rsatkichda ham: $(x^n)\'$ ham, $(a^x)\'$ ham to‘g‘ri kelmaydi. $u^v = e^{v\\ln u}$ deb yozing va zanjir hamda ko‘paytma qoidalarini qo‘llang.'),
      ex: [{ f: 'x^x', d: 'x^x*(ln(x)+1)', ft: 'x^{x}', st: '\\bigl(e^{x\\ln x}\\bigr)\' = e^{x\\ln x}(\\ln x + 1)', dt: 'x^{x}(\\ln x + 1)' }],
    },
    {
      id: 'inverse', g: 'chain', rule: 'inverse',
      note: A(
        'Производная обратной функции — обратная величина к производной исходной; ответ выражается через $y$, нужно $f\' \\ne 0$.',
        'The derivative of the inverse function is the reciprocal of the derivative of the original one; express the answer in terms of $y$; you need $f\' \\ne 0$.',
        'Teskari funksiyaning hosilasi — dastlabki funksiya hosilasiga teskari miqdor; javob $y$ orqali ifodalanadi, $f\' \\ne 0$ bo‘lishi kerak.'),
      ex: [{ f: 'sqrt(x)', d: '1/(2sqrt(x))', ft: 'y = t^{2},\\ t = \\sqrt{y}', dl: "t'(y)", st: '\\dfrac{1}{2t}', dt: '\\dfrac{1}{2\\sqrt{y}}' }],
    },
    {
      id: 'partial', g: 'multi', rule: 'partial',
      note: A(
        'Остальные переменные «заморожены» и ведут себя как числа: слагаемое без переменной даёт $0$, а множитель без неё остаётся множителем: $\\frac{\\partial(ab)}{\\partial a} = b$, $\\frac{\\partial(ab)}{\\partial b} = a$. Для другой переменной роли меняются.',
        'The other variables are “frozen” and behave like numbers: a term without the variable gives $0$, while a factor without it stays a factor: $\\frac{\\partial(ab)}{\\partial a} = b$, $\\frac{\\partial(ab)}{\\partial b} = a$. For another variable the roles swap.',
        'Qolgan o‘zgaruvchilar «muzlatilgan» va son kabi: o‘zgaruvchisiz qo‘shiluvchi $0$ beradi, o‘zgaruvchisiz ko‘paytuvchi esa ko‘paytuvchi bo‘lib qoladi: $\\frac{\\partial(ab)}{\\partial a} = b$, $\\frac{\\partial(ab)}{\\partial b} = a$. Boshqa o‘zgaruvchi uchun rollar almashadi.'),
      ex: [
        { f: 'atan(w*b)-1', d: 'w/(1+w^2*b^2)', ft: '\\ATG(wb) - 1', st: '\\dfrac{1}{1+(wb)^{2}}\\cdot w - 0', dt: '\\dfrac{w}{1+w^{2}b^{2}}', p: true, vars: ['w', 'b'], wrt: 'b' },
        { f: 'w^2*sigma(b)^2', d: '2w*sigma(b)^2', ft: 'w^{2}\\sigma(b)^{2}', st: '\\sigma(b)^{2}\\cdot 2w', dt: '2w\\,\\sigma(b)^{2}', p: true, vars: ['w', 'b'], wrt: 'w' },
        { f: 'w^2*sigma(b)^2', d: '2w^2*sigma(b)^2*(1-sigma(b))', ft: 'w^{2}\\sigma(b)^{2}', st: 'w^{2}\\cdot 2\\sigma(b)\\,\\sigma\'(b)', dt: '2w^{2}\\sigma(b)^{2}\\bigl(1-\\sigma(b)\\bigr)', p: true, vars: ['w', 'b'], wrt: 'b' },
      ],
    },
    {
      id: 'mchain', g: 'multi',
      t: "\\dfrac{d}{dt}\\,f\\bigl(x(t),\\,y(t)\\bigr) = \\dfrac{\\partial f}{\\partial x}\\,x'(t) + \\dfrac{\\partial f}{\\partial y}\\,y'(t)",
      name: A('Цепное правило для нескольких переменных', 'Multivariable chain rule', 'Bir nechta o‘zgaruvchi uchun zanjir qoidasi'),
      note: A(
        'Если переменная влияет на результат несколькими путями, вклады путей складываются. Так обратное распространение ошибки собирает градиент по графу вычислений.',
        'If a variable affects the result along several paths, the contributions of the paths add up. This is how backpropagation collects the gradient over the computation graph.',
        'Agar o‘zgaruvchi natijaga bir nechta yo‘l orqali ta’sir qilsa, yo‘llarning hissalari qo‘shiladi. Xatoni teskari tarqatish hisoblash grafida gradiyentni shunday yig‘adi.'),
      ex: [{ f: 't^2*sin(t)', d: '2t*sin(t)+t^2*cos(t)', ft: 'f = xy,\\ x = t^{2},\\ y = \\sin t', dl: '\\dfrac{df}{dt}', st: 'y\\cdot 2t + x\\cos t', dt: '2t\\sin t + t^{2}\\cos t', vars: ['t'], wrt: 't' }],
    },
  ];

  MC.trainerDTable = { rows, rules, groups: ['pow', 'exp', 'trig', 'inv', 'hyp'], brief, briefGroups };
})(typeof window !== 'undefined' ? window : globalThis);
