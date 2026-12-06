/* =====================================================================================
 * Тренажёр «Цепное правило»: разделы «Градиент» и «Полный дифференциал в точке» (MC.trainerGrad).
 *
 * Пример раздела — это пример «полный дифференциал» (kind = total: частные производные по всем переменным,
 * ∇f и df собираются в trainer.js) с целью goal и данными точки:
 *   goal = 'grad' (заказ kind = gradient): точка P₀ и, может быть, направление dir —
 *     шаги: ∇f(P₀) → |∇f(P₀)| → единичный вектор наискорейшего роста → производная по направлению dir;
 *   goal = 'diff' (заказ kind = differential): точка P₀ и шаг step = {d: [dx, dy…]} или {eta} (шаг градиентного
 *     спуска d = −η∇f(P₀)) — шаги: ∇f(P₀) («ценник») → шаг d (если eta) → df («чек») → точное Δf → Δf − df →
 *     во сколько раз уменьшится Δf − df при шаге в 3 раза меньше; затем таблица с убывающим шагом.
 * Каждое число ученика сверяется с вычисленным тренажёром (fn.expr и частные производные из эталона уже проверены
 * численно); десятичная запись принимается с точностью до округления.
 * Ход шагов — st.pt = {in: {шаг: [строки]}, ok: {шаг: 1 решён | 2 показан}, h: {шаг: 1}, w: ошибок}.
 * Чистая логика работает и в Node.js (тесты), mount — только в браузере.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const E = () => MC.expr;

  const GOALS = { gradient: 'grad', differential: 'diff' };
  const KIND_OF = { grad: 'gradient', diff: 'differential' };
  /** Масштабы шага в таблице «Δf и df»: как в уроке — 1, 1/2, 1/4, 1/10, 1/30. */
  const SCALES = [1, 1 / 2, 1 / 4, 1 / 10, 1 / 30];

  const STR = {
    ru: {
      task: {
        grad: (f, args, pt, dir) => 'Найдите частные производные и градиент $\\nabla ' + f + '$, затем его значение в точке $P_0 = ' + pt + '$, длину $|\\nabla ' + f + '(P_0)|$ и единичный вектор наискорейшего роста' + (dir ? ', а также производную по направлению $\\ell = ' + dir + '$' : '') + '.',
        diff: (f, pt, step, eta) => 'Найдите частные производные, градиент и полный дифференциал $d' + f + '$. Затем в точке $P_0 = ' + pt + '$ ' + (eta ? 'для шага градиентного спуска $' + step + ' = -\\eta\\,\\nabla ' + f + '(P_0)$ при $\\eta = ' + eta + '$' : 'для шага $' + step + '$') + ' сравните $d' + f + '$ с точным приращением $\\Delta ' + f + '$.',
      },
      head: (pt) => 'В точке $P_0 = ' + pt + '$',
      intro: {
        grad: 'Частные производные дают формулы. Теперь — числа: градиент в точке, его длина и направление, куда функция растёт быстрее всего. Шаги открываются по очереди.',
        diff: 'Частные производные дают формулу дифференциала. Теперь — числа: «ценник» (градиент в точке), «чек» (дифференциал на шаге) и сравнение с точным приращением. Шаги открываются по очереди.',
      },
      check: 'Проверить', hint: 'Подсказка', show: 'Показать ответ', showConfirm: 'Показать ответ этого шага? Пример будет засчитан как разобранный.',
      ok: 'Верно.', approx: (v) => 'Верно с точностью до округления; точно: ' + v + '.', empty: 'Заполните поле.', needNum: 'Здесь нужно число (можно выражением: 3/4, sqrt(10)).',
      wrong: 'Пока неверно.', shown: 'Ответ показан.', allOk: 'Все шаги в точке пройдены.',
      examNote: 'Контрольная: числа записываются и проверяются, когда вы завершите контрольную.',
      locked: (n) => 'Дальше ещё ' + n + ' — откроются после этого шага.',
      ph: 'число: 12, −0,72, sqrt(10)',
      steps: {
        g: {
          title: { grad: 'Градиент в точке', diff: 'Градиент в точке — «ценник»' },
          text: {
            grad: (f, pt) => 'Подставьте $P_0 = ' + pt + '$ в частные производные — получится вектор $\\nabla ' + f + '(P_0)$.',
            diff: (f, pt, dfx) => 'Подставьте $P_0 = ' + pt + '$ в частные производные. Это коэффициенты дифференциала в точке — цена единицы сдвига по каждой переменной:\n\n$$' + dfx + '$$',
          },
          hint: (f, pt) => 'Частные производные — в форме выше (или в решении). Подставьте в каждую $P_0 = ' + pt + '$ и посчитайте.',
          explain: (f, g, terms) => '$\\nabla ' + f + '(P_0) = ' + g + '$. При малом сдвиге функция меняется примерно на $' + terms + '$: каждая составляющая градиента — скорость роста по своей переменной.',
        },
        norm: {
          title: 'Длина градиента',
          text: (f) => 'Найдите $|\\nabla ' + f + '(P_0)|$ — длину вектора градиента.',
          hint: (f, sq) => 'Длина вектора — корень из суммы квадратов составляющих: $|\\nabla ' + f + '(P_0)| = \\sqrt{' + sq + '}$.',
          explain: (f, sq, v) => '$|\\nabla ' + f + '(P_0)| = \\sqrt{' + sq + '} \\approx ' + v + '$. Это наибольшая скорость роста функции в точке: на единицу пути вдоль градиента $' + f + '$ растёт примерно на $' + v + '$.',
        },
        unit: {
          title: 'Направление наискорейшего роста',
          text: (f) => 'Найдите единичный вектор $e$ вдоль градиента: в этом направлении $' + f + '$ растёт быстрее всего.',
          hint: (f) => 'Разделите каждую составляющую градиента на его длину: $e = \\dfrac{\\nabla ' + f + '(P_0)}{|\\nabla ' + f + '(P_0)|}$.',
          explain: (f, e, me, perp) => 'Быстрее всего $' + f + '$ растёт вдоль $e \\approx ' + e + '$, быстрее всего убывает — вдоль $-e \\approx ' + me + '$: туда и шагает градиентный спуск.' + (perp ? ' Поперёк градиента, вдоль $' + perp + '$ (по касательной к линии уровня), функция в первом приближении не меняется.' : ''),
        },
        dirder: {
          title: (dir) => 'Производная по направлению $\\ell = ' + dir + '$',
          text: (f, dir) => 'Найдите $\\dfrac{\\partial ' + f + '}{\\partial \\ell}(P_0)$ — скорость изменения $' + f + '$ при движении из $P_0$ в направлении $\\ell = ' + dir + '$.',
          hint: (f, len) => 'Сначала нормируйте направление: $e_\\ell = \\ell/|\\ell|$, $|\\ell| = ' + len + '$. Затем $\\dfrac{\\partial ' + f + '}{\\partial \\ell} = \\nabla ' + f + '(P_0)\\cdot e_\\ell$ — сумма произведений составляющих.',
          explain: (f, calc, v, max) => '$\\dfrac{\\partial ' + f + '}{\\partial \\ell}(P_0) = ' + calc + ' \\approx ' + v + '$. Это $|\\nabla ' + f + '|\\cos\\varphi$, где $\\varphi$ — угол между $\\ell$ и градиентом, поэтому не больше $|\\nabla ' + f + '(P_0)| \\approx ' + max + '$: максимум — вдоль самого градиента.',
        },
        d: {
          title: 'Шаг градиентного спуска',
          text: (f, eta) => 'Шаг идёт против градиента: $d = -\\eta\\,\\nabla ' + f + '(P_0)$ при $\\eta = ' + eta + '$. Найдите его составляющие.',
          hint: (eta) => 'Умножьте каждую составляющую градиента на $-' + eta + '$.',
          explain: (d) => 'Шаг $d = ' + d + '$: против градиента, то есть в сторону наискорейшего убывания.',
        },
        dF: {
          title: 'Дифференциал на шаге — «чек»',
          text: (f, d) => 'Посчитайте $d' + f + '$ на шаге $' + d + '$: цена × количество по каждой переменной, затем сумма.',
          hint: (f, gen) => '$' + gen + '$: подставьте цены (градиент в точке) и количества (шаг).',
          explain: (f, calc, v) => '$d' + f + ' = ' + calc + ' = ' + v + '$. Это скалярное произведение $d' + f + ' = \\nabla ' + f + '(P_0)\\cdot d$: вклады переменных просто складываются, потому что вблизи $P_0$ функция почти линейна — её график почти совпадает с касательной плоскостью.',
          gd: (f, eta, sq, v) => ' При шаге против градиента $d' + f + ' = -\\eta\\,|\\nabla ' + f + '(P_0)|^2 = -' + eta + '\\cdot ' + sq + ' = ' + v + ' < 0$: при любом $\\eta > 0$ функция в первом приближении убывает — поэтому градиентный спуск работает.',
        },
        DF: {
          title: 'Точное приращение',
          text: (f, p1) => 'Найдите $\\Delta ' + f + ' = ' + f + '(P_0 + d) - ' + f + '(P_0)$: посчитайте функцию в сдвинутой точке $' + p1 + '$.',
          hint: (f, p1, f0) => 'Подставьте $' + p1 + '$ в саму функцию $' + f + '$ (не в производные) и вычтите $' + f + '(P_0) = ' + f0 + '$.',
          explain: (f, p1, f1, f0, v) => '$' + f + p1 + ' = ' + f1 + '$, $' + f + '(P_0) = ' + f0 + '$, поэтому $\\Delta ' + f + ' = ' + f1 + ' - ' + f0 + ' = ' + v + '$.',
        },
        err: {
          title: 'Ошибка линейного приближения',
          text: (f) => 'Найдите $\\Delta ' + f + ' - d' + f + '$ — на сколько дифференциал разошёлся с точным приращением.',
          hint: (f, a, b) => 'Из точного приращения вычтите дифференциал: $' + a + ' - (' + b + ')$.',
          explain: (f, v) => '$\\Delta ' + f + ' - d' + f + ' = ' + v + '$. Дифференциал — линейная (главная) часть приращения: он считает изменение по касательной плоскости. Остаток — ошибка линейного приближения.',
        },
        ratio: {
          title: 'Шаг в 3 раза меньше',
          text: (f) => 'Во сколько раз уменьшится $\\Delta ' + f + ' - d' + f + '$, если шаг $d$ уменьшить в 3 раза? Можно посчитать, а можно рассудить.',
          hint: (f) => 'Сравните, как ведут себя слагаемые: $d' + f + '$ пропорционален шагу, а ошибка складывается из произведений приращений ($dx^2$, $dx\\,dy$, …).',
          explain: (f, v) => 'В $\\approx ' + v + '$ раза, то есть примерно в $3^2 = 9$: ошибка $\\Delta ' + f + ' - d' + f + '$ — второго порядка малости, она убывает как квадрат шага, а $d' + f + '$ — только как первая степень. Чем меньше шаг, тем точнее $d' + f + ' \\approx \\Delta ' + f + '$; в этом и смысл слов «главная линейная часть приращения».',
        },
      },
      table: {
        title: 'Чем меньше шаг, тем точнее дифференциал',
        note: 'Тот же шаг, уменьшенный в 2, 4, 10 и 30 раз. В последнем столбце видно: шаг меньше в $k$ раз — ошибка меньше примерно в $k^2$ раз.',
        k: 'шаг', ratio: 'шаг ÷ / ошибка ÷',
      },
      ctx: (list) => 'Шаги в точке (числа, которые ученик находит после частных производных): ' + list + '.',
      ctxStep: (title, st, val) => title + ' — ' + st + ' (эталон: ' + val + ')',
      ctxSt: { new: 'не начат', tried: 'есть попытки', solved: 'верно', shown: 'показан' },
      print: 'Числа в точке',
      rp: {
        point: 'для kind = gradient и differential point должен задавать числа для всех переменных fn.args',
        pointBad: 'в точке point функция или её частные производные не определены',
        zero: 'в точке point градиент равен нулю — выберите точку, где ∇f ≠ 0',
        dir: 'dir должен задавать направление — по числу на каждую переменную, не все нули',
        step: 'для kind = differential нужен step: d — по числу на каждую переменную (не все нули) или eta > 0',
        stepBad: 'в точке point + step функция не определена (шаг выводит из области)',
        linear: 'на этом шаге Δf = df: функция линейна вдоль шага — возьмите нелинейную функцию',
      },
    },
    en: {
      task: {
        grad: (f, args, pt, dir) => 'Find the partial derivatives and the gradient $\\nabla ' + f + '$, then its value at the point $P_0 = ' + pt + '$, its length $|\\nabla ' + f + '(P_0)|$ and the unit vector of steepest ascent' + (dir ? ', and also the directional derivative along $\\ell = ' + dir + '$' : '') + '.',
        diff: (f, pt, step, eta) => 'Find the partial derivatives, the gradient and the total differential $d' + f + '$. Then at the point $P_0 = ' + pt + '$ ' + (eta ? 'for the gradient-descent step $' + step + ' = -\\eta\\,\\nabla ' + f + '(P_0)$ with $\\eta = ' + eta + '$' : 'for the step $' + step + '$') + ' compare $d' + f + '$ with the exact increment $\\Delta ' + f + '$.',
      },
      head: (pt) => 'At the point $P_0 = ' + pt + '$',
      intro: {
        grad: 'The partial derivatives give formulas. Now the numbers: the gradient at the point, its length and the direction in which the function grows fastest. The steps open one after another.',
        diff: 'The partial derivatives give the formula of the differential. Now the numbers: the “price list” (the gradient at the point), the “receipt” (the differential on the step) and the comparison with the exact increment. The steps open one after another.',
      },
      check: 'Check', hint: 'Hint', show: 'Show the answer', showConfirm: 'Show the answer to this step? The problem will count as worked through, not solved.',
      ok: 'Correct.', approx: (v) => 'Correct up to rounding; exactly: ' + v + '.', empty: 'Fill in the field.', needNum: 'A number is needed here (an expression is fine: 3/4, sqrt(10)).',
      wrong: 'Not yet.', shown: 'The answer is shown.', allOk: 'All the steps at the point are done.',
      examNote: 'Test: the numbers are recorded and checked when you finish the test.',
      locked: (n) => n + ' more to go — they open after this step.',
      ph: 'a number: 12, −0.72, sqrt(10)',
      steps: {
        g: {
          title: { grad: 'The gradient at the point', diff: 'The gradient at the point: the “price list”' },
          text: {
            grad: (f, pt) => 'Substitute $P_0 = ' + pt + '$ into the partial derivatives to get the vector $\\nabla ' + f + '(P_0)$.',
            diff: (f, pt, dfx) => 'Substitute $P_0 = ' + pt + '$ into the partial derivatives. These are the coefficients of the differential at the point, the price of a unit shift in each variable:\n\n$$' + dfx + '$$',
          },
          hint: (f, pt) => 'The partial derivatives are in the form above (or in the solution). Substitute $P_0 = ' + pt + '$ into each of them and compute.',
          explain: (f, g, terms) => '$\\nabla ' + f + '(P_0) = ' + g + '$. For a small shift the function changes by about $' + terms + '$: each component of the gradient is the rate of growth in its own variable.',
        },
        norm: {
          title: 'The length of the gradient',
          text: (f) => 'Find $|\\nabla ' + f + '(P_0)|$, the length of the gradient vector.',
          hint: (f, sq) => 'The length of a vector is the square root of the sum of the squares of its components: $|\\nabla ' + f + '(P_0)| = \\sqrt{' + sq + '}$.',
          explain: (f, sq, v) => '$|\\nabla ' + f + '(P_0)| = \\sqrt{' + sq + '} \\approx ' + v + '$. This is the greatest rate of growth of the function at the point: per unit of path along the gradient $' + f + '$ grows by about $' + v + '$.',
        },
        unit: {
          title: 'The direction of steepest ascent',
          text: (f) => 'Find the unit vector $e$ along the gradient: in this direction $' + f + '$ grows fastest.',
          hint: (f) => 'Divide each component of the gradient by its length: $e = \\dfrac{\\nabla ' + f + '(P_0)}{|\\nabla ' + f + '(P_0)|}$.',
          explain: (f, e, me, perp) => '$' + f + '$ grows fastest along $e \\approx ' + e + '$ and decreases fastest along $-e \\approx ' + me + '$: that is where gradient descent steps.' + (perp ? ' Across the gradient, along $' + perp + '$ (tangent to the level line), the function does not change to first order.' : ''),
        },
        dirder: {
          title: (dir) => 'The directional derivative along $\\ell = ' + dir + '$',
          text: (f, dir) => 'Find $\\dfrac{\\partial ' + f + '}{\\partial \\ell}(P_0)$, the rate of change of $' + f + '$ when moving from $P_0$ in the direction $\\ell = ' + dir + '$.',
          hint: (f, len) => 'First normalize the direction: $e_\\ell = \\ell/|\\ell|$, $|\\ell| = ' + len + '$. Then $\\dfrac{\\partial ' + f + '}{\\partial \\ell} = \\nabla ' + f + '(P_0)\\cdot e_\\ell$, the sum of the products of the components.',
          explain: (f, calc, v, max) => '$\\dfrac{\\partial ' + f + '}{\\partial \\ell}(P_0) = ' + calc + ' \\approx ' + v + '$. This is $|\\nabla ' + f + '|\\cos\\varphi$, where $\\varphi$ is the angle between $\\ell$ and the gradient, so it is at most $|\\nabla ' + f + '(P_0)| \\approx ' + max + '$: the maximum is along the gradient itself.',
        },
        d: {
          title: 'The gradient-descent step',
          text: (f, eta) => 'The step goes against the gradient: $d = -\\eta\\,\\nabla ' + f + '(P_0)$ with $\\eta = ' + eta + '$. Find its components.',
          hint: (eta) => 'Multiply each component of the gradient by $-' + eta + '$.',
          explain: (d) => 'The step $d = ' + d + '$ goes against the gradient, that is, towards the steepest descent.',
        },
        dF: {
          title: 'The differential on the step: the “receipt”',
          text: (f, d) => 'Compute $d' + f + '$ on the step $' + d + '$: price × quantity for each variable, then the sum.',
          hint: (f, gen) => '$' + gen + '$: substitute the prices (the gradient at the point) and the quantities (the step).',
          explain: (f, calc, v) => '$d' + f + ' = ' + calc + ' = ' + v + '$. This is the dot product $d' + f + ' = \\nabla ' + f + '(P_0)\\cdot d$: the contributions of the variables simply add up because near $P_0$ the function is almost linear — its graph almost coincides with the tangent plane.',
          gd: (f, eta, sq, v) => ' For a step against the gradient $d' + f + ' = -\\eta\\,|\\nabla ' + f + '(P_0)|^2 = -' + eta + '\\cdot ' + sq + ' = ' + v + ' < 0$: for any $\\eta > 0$ the function decreases to first order — that is why gradient descent works.',
        },
        DF: {
          title: 'The exact increment',
          text: (f, p1) => 'Find $\\Delta ' + f + ' = ' + f + '(P_0 + d) - ' + f + '(P_0)$: evaluate the function at the shifted point $' + p1 + '$.',
          hint: (f, p1, f0) => 'Substitute $' + p1 + '$ into the function $' + f + '$ itself (not into the derivatives) and subtract $' + f + '(P_0) = ' + f0 + '$.',
          explain: (f, p1, f1, f0, v) => '$' + f + p1 + ' = ' + f1 + '$, $' + f + '(P_0) = ' + f0 + '$, so $\\Delta ' + f + ' = ' + f1 + ' - ' + f0 + ' = ' + v + '$.',
        },
        err: {
          title: 'The error of the linear approximation',
          text: (f) => 'Find $\\Delta ' + f + ' - d' + f + '$: how far the differential is from the exact increment.',
          hint: (f, a, b) => 'Subtract the differential from the exact increment: $' + a + ' - (' + b + ')$.',
          explain: (f, v) => '$\\Delta ' + f + ' - d' + f + ' = ' + v + '$. The differential is the linear (principal) part of the increment: it measures the change along the tangent plane. The remainder is the error of the linear approximation.',
        },
        ratio: {
          title: 'A step three times smaller',
          text: (f) => 'By what factor does $\\Delta ' + f + ' - d' + f + '$ decrease if the step $d$ is made 3 times smaller? You can compute it or reason it out.',
          hint: (f) => 'Compare how the terms behave: $d' + f + '$ is proportional to the step, while the error is made of products of increments ($dx^2$, $dx\\,dy$, …).',
          explain: (f, v) => 'By a factor of $\\approx ' + v + '$, that is, about $3^2 = 9$: the error $\\Delta ' + f + ' - d' + f + '$ is of second order, it shrinks like the square of the step, while $d' + f + '$ shrinks only like its first power. The smaller the step, the more accurate $d' + f + ' \\approx \\Delta ' + f + '$ — that is what “the principal linear part of the increment” means.',
        },
      },
      table: {
        title: 'The smaller the step, the more accurate the differential',
        note: 'The same step made 2, 4, 10 and 30 times smaller. The last column shows it: the step is $k$ times smaller, the error is about $k^2$ times smaller.',
        k: 'step', ratio: 'step ÷ / error ÷',
      },
      ctx: (list) => 'Steps at the point (numbers the student finds after the partial derivatives): ' + list + '.',
      ctxStep: (title, st, val) => title + ' — ' + st + ' (reference: ' + val + ')',
      ctxSt: { new: 'not started', tried: 'attempted', solved: 'correct', shown: 'shown' },
      print: 'Numbers at the point',
      rp: {
        point: 'for kind = gradient and differential, point must give numbers for all variables of fn.args',
        pointBad: 'at the point the function or its partial derivatives are undefined',
        zero: 'the gradient is zero at the point — choose a point where ∇f ≠ 0',
        dir: 'dir must give a direction — a number for each variable, not all zeros',
        step: 'kind = differential needs step: d — a number for each variable (not all zeros) or eta > 0',
        stepBad: 'the function is undefined at point + step (the step leaves the domain)',
        linear: 'on this step Δf = df: the function is linear along the step — take a nonlinear function',
      },
    },
    uz: {
      task: {
        grad: (f, args, pt, dir) => 'Xususiy hosilalarni va $\\nabla ' + f + '$ gradiyentni toping, so‘ng uning $P_0 = ' + pt + '$ nuqtadagi qiymatini, uzunligi $|\\nabla ' + f + '(P_0)|$ ni va eng tez o‘sish birlik vektorini' + (dir ? ', shuningdek $\\ell = ' + dir + '$ yo‘nalish bo‘yicha hosilani' : '') + ' toping.',
        diff: (f, pt, step, eta) => 'Xususiy hosilalarni, gradiyentni va $d' + f + '$ to‘liq differensialni toping. So‘ng $P_0 = ' + pt + '$ nuqtada ' + (eta ? '$\\eta = ' + eta + '$ dagi $' + step + ' = -\\eta\\,\\nabla ' + f + '(P_0)$ gradiyent tushish qadami uchun' : '$' + step + '$ qadam uchun') + ' $d' + f + '$ ni aniq orttirma $\\Delta ' + f + '$ bilan solishtiring.',
      },
      head: (pt) => '$P_0 = ' + pt + '$ nuqtada',
      intro: {
        grad: 'Xususiy hosilalar formulalarni beradi. Endi sonlar: nuqtadagi gradiyent, uning uzunligi va funksiya eng tez o‘sadigan yo‘nalish. Qadamlar birin-ketin ochiladi.',
        diff: 'Xususiy hosilalar differensial formulasini beradi. Endi sonlar: «narxnoma» (nuqtadagi gradiyent), «chek» (qadamdagi differensial) va aniq orttirma bilan solishtirish. Qadamlar birin-ketin ochiladi.',
      },
      check: 'Tekshirish', hint: 'Maslahat', show: 'Javobni ko‘rsatish', showConfirm: 'Bu qadam javobini ko‘rsataymi? Misol yechilgan emas, tahlil qilingan deb hisoblanadi.',
      ok: 'To‘g‘ri.', approx: (v) => 'Yaxlitlash aniqligida to‘g‘ri; aniq qiymat: ' + v + '.', empty: 'Maydonni to‘ldiring.', needNum: 'Bu yerda son kerak (ifoda ham bo‘ladi: 3/4, sqrt(10)).',
      wrong: 'Hozircha noto‘g‘ri.', shown: 'Javob ko‘rsatildi.', allOk: 'Nuqtadagi barcha qadamlar bajarildi.',
      examNote: 'Nazorat ishi: sonlar yoziladi va nazorat ishini yakunlaganingizda tekshiriladi.',
      locked: (n) => 'Yana ' + n + ' ta qadam — bu qadamdan keyin ochiladi.',
      ph: 'son: 12, −0,72, sqrt(10)',
      steps: {
        g: {
          title: { grad: 'Nuqtadagi gradiyent', diff: 'Nuqtadagi gradiyent — «narxnoma»' },
          text: {
            grad: (f, pt) => '$P_0 = ' + pt + '$ ni xususiy hosilalarga qo‘ying — $\\nabla ' + f + '(P_0)$ vektor hosil bo‘ladi.',
            diff: (f, pt, dfx) => '$P_0 = ' + pt + '$ ni xususiy hosilalarga qo‘ying. Bular nuqtadagi differensial koeffitsiyentlari — har bir o‘zgaruvchi bo‘yicha birlik siljish narxi:\n\n$$' + dfx + '$$',
          },
          hint: (f, pt) => 'Xususiy hosilalar — yuqoridagi shaklda (yoki yechimda). Har biriga $P_0 = ' + pt + '$ ni qo‘yib hisoblang.',
          explain: (f, g, terms) => '$\\nabla ' + f + '(P_0) = ' + g + '$. Kichik siljishda funksiya taxminan $' + terms + '$ ga o‘zgaradi: gradiyentning har bir tashkil etuvchisi — o‘z o‘zgaruvchisi bo‘yicha o‘sish tezligi.',
        },
        norm: {
          title: 'Gradiyent uzunligi',
          text: (f) => '$|\\nabla ' + f + '(P_0)|$ ni — gradiyent vektorining uzunligini toping.',
          hint: (f, sq) => 'Vektor uzunligi — tashkil etuvchilar kvadratlari yig‘indisidan ildiz: $|\\nabla ' + f + '(P_0)| = \\sqrt{' + sq + '}$.',
          explain: (f, sq, v) => '$|\\nabla ' + f + '(P_0)| = \\sqrt{' + sq + '} \\approx ' + v + '$. Bu funksiyaning nuqtadagi eng katta o‘sish tezligi: gradiyent bo‘ylab birlik yo‘lda $' + f + '$ taxminan $' + v + '$ ga o‘sadi.',
        },
        unit: {
          title: 'Eng tez o‘sish yo‘nalishi',
          text: (f) => 'Gradiyent bo‘ylab $e$ birlik vektorni toping: shu yo‘nalishda $' + f + '$ eng tez o‘sadi.',
          hint: (f) => 'Gradiyentning har bir tashkil etuvchisini uning uzunligiga bo‘ling: $e = \\dfrac{\\nabla ' + f + '(P_0)}{|\\nabla ' + f + '(P_0)|}$.',
          explain: (f, e, me, perp) => '$' + f + '$ eng tez $e \\approx ' + e + '$ bo‘ylab o‘sadi, eng tez $-e \\approx ' + me + '$ bo‘ylab kamayadi: gradiyent tushish aynan shu tomonga qadam tashlaydi.' + (perp ? ' Gradiyentga ko‘ndalang, $' + perp + '$ bo‘ylab (sath chizig‘iga urinma bo‘ylab), funksiya birinchi yaqinlashishda o‘zgarmaydi.' : ''),
        },
        dirder: {
          title: (dir) => '$\\ell = ' + dir + '$ yo‘nalish bo‘yicha hosila',
          text: (f, dir) => '$\\dfrac{\\partial ' + f + '}{\\partial \\ell}(P_0)$ ni toping — $P_0$ dan $\\ell = ' + dir + '$ yo‘nalishda harakatlanganda $' + f + '$ ning o‘zgarish tezligi.',
          hint: (f, len) => 'Avval yo‘nalishni normallang: $e_\\ell = \\ell/|\\ell|$, $|\\ell| = ' + len + '$. So‘ng $\\dfrac{\\partial ' + f + '}{\\partial \\ell} = \\nabla ' + f + '(P_0)\\cdot e_\\ell$ — tashkil etuvchilar ko‘paytmalari yig‘indisi.',
          explain: (f, calc, v, max) => '$\\dfrac{\\partial ' + f + '}{\\partial \\ell}(P_0) = ' + calc + ' \\approx ' + v + '$. Bu $|\\nabla ' + f + '|\\cos\\varphi$, bunda $\\varphi$ — $\\ell$ va gradiyent orasidagi burchak, shuning uchun u $|\\nabla ' + f + '(P_0)| \\approx ' + max + '$ dan katta emas: eng kattasi — gradiyentning o‘zi bo‘ylab.',
        },
        d: {
          title: 'Gradiyent tushish qadami',
          text: (f, eta) => 'Qadam gradiyentga qarshi: $\\eta = ' + eta + '$ da $d = -\\eta\\,\\nabla ' + f + '(P_0)$. Uning tashkil etuvchilarini toping.',
          hint: (eta) => 'Gradiyentning har bir tashkil etuvchisini $-' + eta + '$ ga ko‘paytiring.',
          explain: (d) => '$d = ' + d + '$ qadam gradiyentga qarshi, ya’ni eng tez kamayish tomonga.',
        },
        dF: {
          title: 'Qadamdagi differensial — «chek»',
          text: (f, d) => '$' + d + '$ qadamda $d' + f + '$ ni hisoblang: har bir o‘zgaruvchi bo‘yicha narx × miqdor, so‘ng yig‘indi.',
          hint: (f, gen) => '$' + gen + '$: narxlarni (nuqtadagi gradiyent) va miqdorlarni (qadam) qo‘ying.',
          explain: (f, calc, v) => '$d' + f + ' = ' + calc + ' = ' + v + '$. Bu skalyar ko‘paytma $d' + f + ' = \\nabla ' + f + '(P_0)\\cdot d$: o‘zgaruvchilar hissalari shunchaki qo‘shiladi, chunki $P_0$ yaqinida funksiya deyarli chiziqli — uning grafigi urinma tekislik bilan deyarli ustma-ust tushadi.',
          gd: (f, eta, sq, v) => ' Gradiyentga qarshi qadamda $d' + f + ' = -\\eta\\,|\\nabla ' + f + '(P_0)|^2 = -' + eta + '\\cdot ' + sq + ' = ' + v + ' < 0$: har qanday $\\eta > 0$ da funksiya birinchi yaqinlashishda kamayadi — gradiyent tushish shuning uchun ishlaydi.',
        },
        DF: {
          title: 'Aniq orttirma',
          text: (f, p1) => '$\\Delta ' + f + ' = ' + f + '(P_0 + d) - ' + f + '(P_0)$ ni toping: funksiyani siljigan $' + p1 + '$ nuqtada hisoblang.',
          hint: (f, p1, f0) => '$' + p1 + '$ ni $' + f + '$ funksiyaning o‘ziga (hosilalarga emas) qo‘ying va $' + f + '(P_0) = ' + f0 + '$ ni ayiring.',
          explain: (f, p1, f1, f0, v) => '$' + f + p1 + ' = ' + f1 + '$, $' + f + '(P_0) = ' + f0 + '$, demak $\\Delta ' + f + ' = ' + f1 + ' - ' + f0 + ' = ' + v + '$.',
        },
        err: {
          title: 'Chiziqli yaqinlashtirish xatosi',
          text: (f) => '$\\Delta ' + f + ' - d' + f + '$ ni toping — differensial aniq orttirmadan qanchaga farq qildi.',
          hint: (f, a, b) => 'Aniq orttirmadan differensialni ayiring: $' + a + ' - (' + b + ')$.',
          explain: (f, v) => '$\\Delta ' + f + ' - d' + f + ' = ' + v + '$. Differensial — orttirmaning chiziqli (bosh) qismi: u o‘zgarishni urinma tekislik bo‘yicha hisoblaydi. Qoldiq — chiziqli yaqinlashtirish xatosi.',
        },
        ratio: {
          title: 'Qadam 3 marta kichik',
          text: (f) => 'Agar $d$ qadamni 3 marta kichraytirsak, $\\Delta ' + f + ' - d' + f + '$ necha marta kamayadi? Hisoblash ham, mulohaza qilish ham mumkin.',
          hint: (f) => 'Qo‘shiluvchilar qanday o‘zgarishini solishtiring: $d' + f + '$ qadamga proporsional, xato esa orttirmalar ko‘paytmalaridan ($dx^2$, $dx\\,dy$, …) tuziladi.',
          explain: (f, v) => '$\\approx ' + v + '$ marta, ya’ni taxminan $3^2 = 9$ marta: $\\Delta ' + f + ' - d' + f + '$ xato — ikkinchi tartibli kichik miqdor, u qadam kvadrati kabi kamayadi, $d' + f + '$ esa faqat birinchi darajasi kabi. Qadam qancha kichik bo‘lsa, $d' + f + ' \\approx \\Delta ' + f + '$ shuncha aniq — «orttirmaning bosh chiziqli qismi» degani shu.',
        },
      },
      table: {
        title: 'Qadam qancha kichik bo‘lsa, differensial shuncha aniq',
        note: 'O‘sha qadam 2, 4, 10 va 30 marta kichraytirilgan. Oxirgi ustunda ko‘rinadi: qadam $k$ marta kichik — xato taxminan $k^2$ marta kichik.',
        k: 'qadam', ratio: 'qadam ÷ / xato ÷',
      },
      ctx: (list) => 'Nuqtadagi qadamlar (o‘quvchi xususiy hosilalardan keyin topadigan sonlar): ' + list + '.',
      ctxStep: (title, st, val) => title + ' — ' + st + ' (namuna: ' + val + ')',
      ctxSt: { new: 'boshlanmagan', tried: 'urinishlar bor', solved: 'to‘g‘ri', shown: 'ko‘rsatilgan' },
      print: 'Nuqtadagi sonlar',
      rp: {
        point: 'kind = gradient va differential uchun point fn.args dagi barcha o‘zgaruvchilarga son berishi kerak',
        pointBad: 'point nuqtada funksiya yoki uning xususiy hosilalari aniqlanmagan',
        zero: 'point nuqtada gradiyent nolga teng — ∇f ≠ 0 bo‘lgan nuqtani tanlang',
        dir: 'dir yo‘nalishni berishi kerak — har bir o‘zgaruvchiga bittadan son, hammasi nol emas',
        step: 'kind = differential uchun step kerak: d — har bir o‘zgaruvchiga son (hammasi nol emas) yoki eta > 0',
        stepBad: 'point + step nuqtada funksiya aniqlanmagan (qadam sohadan chiqaradi)',
        linear: 'bu qadamda Δf = df: funksiya qadam bo‘ylab chiziqli — chiziqli bo‘lmagan funksiya oling',
      },
    },
  };
  const S = (lang) => STR[lang] || STR.ru;
  // «Шаг меньше в k раз → ошибка меньше примерно в k² раз»: на слова «шаг» в узбекском — без склонения
  const WRONG = {
    ru: {
      other: 'Похоже, это значение другой частной производной.', sign: 'Знак не тот.', fself: 'Это значение самой функции, а не частной производной.',
      sqrt: 'Не забудьте корень: длина — $\\sqrt{\\ldots}$, а не сумма квадратов.', abs: 'Длина вектора — не сумма модулей, а корень из суммы квадратов.',
      notUnit: 'Это составляющая самого градиента: её нужно разделить на длину $|\\nabla f(P_0)|$.', down: 'Это направление наискорейшего убывания, а нужен рост.',
      noNorm: (len) => 'Направление $\\ell$ нужно сначала нормировать: разделите на $|\\ell| = ' + len + '$.',
      plusEta: 'Шаг градиентного спуска идёт против градиента: со знаком минус.',
      isDF: 'Это точное приращение $\\Delta f$; дифференциал считается по ценам: сумма «частная производная × приращение».',
      isdF: 'Это дифференциал $df$; точное приращение — разность значений функции $f(P_0 + d) - f(P_0)$.',
      isF1: (f0) => 'Это значение функции в новой точке; вычтите $f(P_0) = ' + f0 + '$.',
      errSign: 'Знак: из $\\Delta f$ вычитается $df$, а не наоборот.',
      three: 'Ошибка убывает быстрее шага: она второго порядка малости — пропорциональна квадрату шага.',
    },
    en: {
      other: 'This looks like the value of another partial derivative.', sign: 'The sign is wrong.', fself: 'This is the value of the function itself, not of a partial derivative.',
      sqrt: 'Don’t forget the square root: the length is $\\sqrt{\\ldots}$, not the sum of squares.', abs: 'The length of a vector is not the sum of absolute values but the square root of the sum of squares.',
      notUnit: 'This is a component of the gradient itself: divide it by the length $|\\nabla f(P_0)|$.', down: 'This is the direction of steepest descent, but we need ascent.',
      noNorm: (len) => 'Normalize the direction $\\ell$ first: divide by $|\\ell| = ' + len + '$.',
      plusEta: 'A gradient-descent step goes against the gradient: with a minus sign.',
      isDF: 'This is the exact increment $\\Delta f$; the differential uses the prices: the sum of “partial derivative × increment”.',
      isdF: 'This is the differential $df$; the exact increment is the difference of the function’s values $f(P_0 + d) - f(P_0)$.',
      isF1: (f0) => 'This is the function’s value at the new point; subtract $f(P_0) = ' + f0 + '$.',
      errSign: 'The sign: $df$ is subtracted from $\\Delta f$, not the other way round.',
      three: 'The error shrinks faster than the step: it is of second order — proportional to the square of the step.',
    },
    uz: {
      other: 'Bu boshqa xususiy hosilaning qiymatiga o‘xshaydi.', sign: 'Ishora noto‘g‘ri.', fself: 'Bu xususiy hosilaning emas, funksiyaning o‘zining qiymati.',
      sqrt: 'Ildizni unutmang: uzunlik — $\\sqrt{\\ldots}$, kvadratlar yig‘indisi emas.', abs: 'Vektor uzunligi — modullar yig‘indisi emas, kvadratlar yig‘indisidan ildiz.',
      notUnit: 'Bu gradiyentning o‘zining tashkil etuvchisi: uni $|\\nabla f(P_0)|$ uzunlikka bo‘lish kerak.', down: 'Bu eng tez kamayish yo‘nalishi, bizga esa o‘sish kerak.',
      noNorm: (len) => 'Avval $\\ell$ yo‘nalishni normallang: $|\\ell| = ' + len + '$ ga bo‘ling.',
      plusEta: 'Gradiyent tushish qadami gradiyentga qarshi: minus ishora bilan.',
      isDF: 'Bu aniq orttirma $\\Delta f$; differensial narxlar bo‘yicha hisoblanadi: «xususiy hosila × orttirma» yig‘indisi.',
      isdF: 'Bu $df$ differensial; aniq orttirma — funksiya qiymatlari ayirmasi $f(P_0 + d) - f(P_0)$.',
      isF1: (f0) => 'Bu funksiyaning yangi nuqtadagi qiymati; $f(P_0) = ' + f0 + '$ ni ayiring.',
      errSign: 'Ishora: $\\Delta f$ dan $df$ ayiriladi, aksincha emas.',
      three: 'Xato qadamdan tezroq kamayadi: u ikkinchi tartibli kichik — qadam kvadratiga proporsional.',
    },
  };

  /* ------------------------------------- числа ------------------------------------- */
  /** Число для текста: d знаков после запятой (у малых чисел — больше, чтобы были видны 3 значащие цифры). */
  function num(x, lang = 'ru', d = 4) {
    if (!Number.isFinite(x)) return '—';
    const ax = Math.abs(x);
    const dd = ax > 0 && ax < 1 ? Math.min(10, Math.max(d, Math.ceil(-Math.log10(ax)) + 2)) : d;
    let s = String(Number(x.toFixed(dd)));
    if (s === '-0') s = '0';
    if (/e/.test(s)) s = x.toFixed(dd);
    return s.replace('-', '−').replace('.', lang === 'en' ? '.' : ',');
  }
  const ntex = (x, lang, d) => num(x, lang, d).replace(',', '{,}').replace('−', '-');
  /** Число в скобках, если отрицательное: для произведений «12·(−0,72)». */
  const ptex = (x, lang, d) => (x < 0 ? '(' + ntex(x, lang, d) + ')' : ntex(x, lang, d));
  const sepTex = (lang) => (lang === 'en' ? ',\\ ' : ';\\ ');
  const vecTex = (xs, lang, d) => '(' + xs.map((x) => ntex(x, lang, d)).join(sepTex(lang)) + ')';
  const dot = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0);
  /** Значение из ответа ИИ: число или выражение без переменных («1/2», «pi/4»). */
  function numOf(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && v.trim()) {
      const c = E().compile(v, []);
      return c.ok && !c.vars.length ? c.eval({}) : NaN;
    }
    return NaN;
  }
  const cleanTex = (s) => String(s == null ? '' : s).replace(/\u0000/g, '').replace(/\$/g, '').trim().slice(0, 120);

  /* ------------------------------- проверка примера -------------------------------- */
  /** Цель примера по заказу: kind = gradient | differential или явное goal. */
  const goalOf = (raw) => (raw ? GOALS[raw.kind] || (raw.goal === 'grad' || raw.goal === 'diff' ? raw.goal : null) : null);

  /**
   * Данные точки для примера раздела (problem — уже проверенный пример kind = total): goal, point, dir, step.
   * Ответ — список ошибок (пустой — всё верно); problem дополняется на месте.
   */
  function prepare(raw, problem, lang = 'ru') {
    const goal = goalOf(raw);
    if (!goal) return [];
    const R = S(lang).rp;
    const args = problem.fn.args;
    const n = args.length;
    const pts = Array.isArray(raw.point) ? raw.point : [];
    const point = [];
    for (const a of args) {
      const it = pts.find((x) => x && x.name === a);
      const v = numOf(it ? it.value : NaN);
      if (!Number.isFinite(v) || Math.abs(v) > 1e4) return ['point: ' + R.point];
      point.push({ name: a, value: v, tex: cleanTex(it.tex) || ntex(v, lang, 4) });
    }
    problem.goal = goal;
    problem.point = point;
    const D = data(problem);
    if (!D) return ['point: ' + R.pointBad];
    if (D.norm < 1e-9) return ['point: ' + R.zero];
    if (goal === 'grad') {
      const dir = Array.isArray(raw.dir) ? raw.dir.map(numOf) : [];
      if (dir.length) {
        if (dir.length !== n || !dir.every(Number.isFinite) || Math.hypot(...dir) < 1e-9) return ['dir: ' + R.dir];
        problem.dir = dir;
      }
      return [];
    }
    const st = raw.step && typeof raw.step === 'object' ? raw.step : {};
    const eta = numOf(st.eta);
    const d = Array.isArray(st.d) ? st.d.map(numOf) : [];
    if (Number.isFinite(eta) && eta > 0) problem.step = { eta };
    else if (d.length === n && d.every(Number.isFinite) && Math.hypot(...d) > 1e-9) problem.step = { d };
    else return ['step: ' + R.step];
    const D2 = data(problem);
    if (!D2 || !D2.diff) return ['step: ' + R.stepBad];
    if (Math.abs(D2.diff.err) < 1e-9 * Math.max(1, Math.abs(D2.diff.DF))) return ['step: ' + R.linear];
    return [];
  }

  /**
   * Всё, что считает раздел (null — пример не из раздела или в точке что-то не определено):
   * {goal, F, args, s0, f0, g, norm, unit, dir?: {v, len, e, dd}, diff?: {eta, d, dF, p1, f1, DF, err, ratio, rows}}.
   */
  function data(p) {
    if (!p || !p.goal || !Array.isArray(p.parts) || !Array.isArray(p.point) || p.point.length !== p.fn.args.length) return null;
    const args = p.fn.args;
    const fc = E().compile(p.fn.expr, args);
    const gc = p.parts.map((q) => E().compile(q.answer.expr, args));
    if (!fc.ok || !gc.every((c) => c.ok)) return null;
    const s0 = {};
    p.point.forEach((q) => (s0[q.name] = q.value));
    const f = (s) => fc.eval(s);
    const f0 = f(s0);
    const g = gc.map((c) => c.eval(s0));
    if (!E().finite(f0) || !g.every((x) => E().finite(x))) return null;
    const norm = Math.hypot(...g);
    const out = { goal: p.goal, F: p.fn.name, args, s0, f0, g, norm, unit: g.map((x) => x / (norm || 1)) };
    if (p.dir) {
      const len = Math.hypot(...p.dir);
      const e = p.dir.map((x) => x / len);
      out.dir = { v: p.dir, len, e, dd: dot(g, e), raw: dot(g, p.dir) };
    }
    if (p.goal === 'diff' && p.step) {
      const eta = p.step.eta || 0;
      const d = eta ? g.map((x) => -eta * x) : p.step.d.slice();
      const at = (k) => {
        const s = {};
        args.forEach((a, i) => (s[a] = s0[a] + k * d[i]));
        return s;
      };
      const row = (k) => {
        const f1 = f(at(k));
        const dF = k * dot(g, d);
        const DF = f1 - f0;
        return { k, d: d.map((x) => x * k), f1, DF, dF, err: DF - dF };
      };
      const rows = SCALES.map(row);
      if (!rows.every((r) => E().finite(r.f1))) return null;
      const r1 = rows[0];
      const r3 = row(1 / 3);
      if (!E().finite(r3.f1)) return null;
      out.diff = { eta, d, dF: r1.dF, p1: args.map((a, i) => s0[a] + d[i]), f1: r1.f1, DF: r1.DF, err: r1.err, ratio: r1.err / r3.err, rows };
    }
    return out;
  }

  /* ----------------------------------- шаги ----------------------------------- */
  /** Ключи шагов примера по порядку. */
  function stepKeys(p) {
    if (!p || !p.goal) return [];
    if (p.goal === 'grad') return ['g', 'norm', 'unit'].concat(p.dir ? ['dirder'] : []);
    return ['g'].concat(p.step && p.step.eta ? ['d'] : [], ['dF', 'DF', 'err', 'ratio']);
  }

  /** Текстовая запись точки и шага для условия. */
  function pointTex(p, lang) {
    return '(' + p.point.map((q) => q.tex).join(sepTex(lang)) + ')';
  }
  const stepNameL = (p, lang) => '(' + p.fn.args.map((a) => 'd' + a).join(sepTex(lang)) + ')';

  /**
   * Шаги в точке: [{key, title, text, fields: [{lhs, value, label}], hint, explain}] — тексты с $…$ (Markdown),
   * value — верное число. D — data(p).
   */
  function steps(p, lang = 'ru') {
    const D = data(p);
    if (!D) return [];
    const L = S(lang).steps;
    const f = D.F;
    const args = D.args;
    const n4 = (x) => ntex(x, lang, 4);
    const pt = pointTex(p, lang);
    const dd = (a) => '\\dfrac{\\partial ' + f + '}{\\partial ' + a + '}';
    const gTex = vecTex(D.g, lang, 4);
    const out = [];
    for (const key of stepKeys(p)) {
      if (key === 'g') {
        const terms = D.g.map((x, k) => (k ? (x < 0 ? ' - ' : ' + ') + ntex(Math.abs(x), lang, 4) : n4(x)) + '\\,d' + args[k]).join('');
        const dfBox = 'd' + f + '(P_0) = ' + args.map((a) => '\\boxed{\\phantom{0}}\\,d' + a).join(' + ');
        out.push({
          key, title: L.g.title[D.goal], text: D.goal === 'diff' ? L.g.text.diff(f, pt, dfBox) : L.g.text.grad(f, pt),
          fields: args.map((a, k) => ({ lhs: dd(a) + '(P_0)', value: D.g[k], label: '∂' + f + '/∂' + a + '(P₀)' })),
          hint: L.g.hint(f, pt), explain: L.g.explain(f, gTex, terms),
        });
      } else if (key === 'norm') {
        const sq = D.g.map((x) => ptex(x, lang, 4) + '^2').join(' + ');
        out.push({ key, title: L.norm.title, text: L.norm.text(f), fields: [{ lhs: '|\\nabla ' + f + '(P_0)|', value: D.norm, label: '|∇' + f + '(P₀)|' }], hint: L.norm.hint(f, sq), explain: L.norm.explain(f, sq + ' = ' + n4(D.norm * D.norm), n4(D.norm)) });
      } else if (key === 'unit') {
        const perp = args.length === 2 ? vecTex([-D.unit[1], D.unit[0]], lang, 3) : '';
        out.push({
          key, title: L.unit.title, text: L.unit.text(f),
          fields: args.map((a, k) => ({ lhs: 'e_{' + a + '}', value: D.unit[k], label: 'e_' + a })),
          hint: L.unit.hint(f), explain: L.unit.explain(f, vecTex(D.unit, lang, 3), vecTex(D.unit.map((x) => -x), lang, 3), perp),
        });
      } else if (key === 'dirder') {
        const dir = vecTex(D.dir.v, lang, 3);
        const calc = '\\dfrac{' + D.g.map((x, k) => ptex(x, lang, 4) + '\\cdot ' + ptex(D.dir.v[k], lang, 3)).join(' + ') + '}{' + n4(D.dir.len) + '}';
        out.push({
          key, title: L.dirder.title(dir), text: L.dirder.text(f, dir),
          fields: [{ lhs: '\\dfrac{\\partial ' + f + '}{\\partial \\ell}(P_0)', value: D.dir.dd, label: '∂' + f + '/∂ℓ(P₀)' }],
          hint: L.dirder.hint(f, n4(D.dir.len)), explain: L.dirder.explain(f, calc, n4(D.dir.dd), n4(D.norm)),
        });
      } else if (key === 'd') {
        const eta = n4(D.diff.eta);
        out.push({
          key, title: L.d.title, text: L.d.text(f, eta),
          fields: args.map((a, k) => ({ lhs: 'd' + a, value: D.diff.d[k], label: 'd' + a })),
          hint: L.d.hint(eta), explain: L.d.explain(vecTex(D.diff.d, lang, 4)),
        });
      } else if (key === 'dF') {
        const dv = stepNameL(p, lang) + ' = ' + vecTex(D.diff.d, lang, 4);
        const gen = 'd' + f + ' = ' + args.map((a) => dd(a) + '\\,d' + a).join(' + ');
        const calc = D.g.map((x, k) => ptex(x, lang, 4) + '\\cdot ' + ptex(D.diff.d[k], lang, 4)).join(' + ') + ' = ' + D.g.map((x, k) => (k ? (x * D.diff.d[k] < 0 ? ' - ' : ' + ') + ntex(Math.abs(x * D.diff.d[k]), lang, 4) : n4(x * D.diff.d[k]))).join('');
        let explain = L.dF.explain(f, calc, n4(D.diff.dF));
        if (D.diff.eta) explain += L.dF.gd(f, n4(D.diff.eta), n4(D.norm * D.norm), n4(D.diff.dF));
        out.push({ key, title: L.dF.title, text: L.dF.text(f, dv), fields: [{ lhs: 'd' + f, value: D.diff.dF, label: 'd' + f }], hint: L.dF.hint(f, gen), explain });
      } else if (key === 'DF') {
        const p1 = vecTex(D.diff.p1, lang, 4);
        out.push({
          key, title: L.DF.title, text: L.DF.text(f, p1),
          fields: [{ lhs: '\\Delta ' + f, value: D.diff.DF, label: 'Δ' + f }],
          hint: L.DF.hint(f, p1, n4(D.f0)), explain: L.DF.explain(f, p1, n4(D.diff.f1), ptex(D.f0, lang, 4), n4(D.diff.DF)),
        });
      } else if (key === 'err') {
        out.push({
          key, title: L.err.title, text: L.err.text(f),
          fields: [{ lhs: '\\Delta ' + f + ' - d' + f, value: D.diff.err, label: 'Δ' + f + ' − d' + f }],
          hint: L.err.hint(f, n4(D.diff.DF), n4(D.diff.dF)), explain: L.err.explain(f, n4(D.diff.err)),
        });
      } else if (key === 'ratio') {
        out.push({
          key, title: L.ratio.title, text: L.ratio.text(f),
          fields: [{ lhs: '\\dfrac{(\\Delta ' + f + ' - d' + f + ')_{d}}{(\\Delta ' + f + ' - d' + f + ')_{d/3}}', value: D.diff.ratio, label: 'ratio' }],
          hint: L.ratio.hint(f), explain: L.ratio.explain(f, ntex(D.diff.ratio, lang, 2)),
        });
      }
    }
    return out;
  }

  /** Таблица «Δf и df при убывающем шаге»: {cols, rows: [[…TeX]]} — для шага, который уже найден. */
  function table(p, lang = 'ru') {
    const D = data(p);
    if (!D || !D.diff) return null;
    const f = D.F;
    const T = S(lang).table;
    const cols = D.args.map((a) => 'd' + a).concat(['\\Delta ' + f, 'd' + f, '\\Delta ' + f + ' - d' + f]);
    const rows = D.diff.rows.map((r, i) => {
      const prev = i ? D.diff.rows[i - 1] : null;
      const cells = r.d.map((x) => ntex(x, lang, 5)).concat([ntex(r.DF, lang, 5), ntex(r.dF, lang, 5), ntex(r.err, lang, 5)]);
      const ratio = prev ? ntex(prev.k / r.k, lang, 2) + '\\ \\to\\ ' + ntex(prev.err / r.err, lang, 2) : '';
      return { cells, ratio };
    });
    return { cols, rows, title: T.title, note: T.note, ratioLabel: T.ratio };
  }

  /* ----------------------------- проверка чисел ученика ----------------------------- */
  /** Сколько знаков после запятой в десятичной записи ученика (иначе −1). */
  function decimals(src) {
    const m = String(src).replace(/\s/g, '').replace('−', '-').match(/^[-+]?\d*[.,](\d+)$/);
    return m ? m[1].length : -1;
  }
  /** Похоже ли число ученика x на y: точно или с точностью до округления записанной десятичной дроби. */
  function near(x, y, src) {
    if (!E().finite(x) || !E().finite(y)) return false;
    if (Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y))) return 'exact';
    const dec = decimals(src);
    if (dec >= 0 && Math.abs(x - y) <= Math.max(0.5 * Math.pow(10, -dec) + 1e-12, 0.002 * Math.abs(y))) return 'approx';
    return false;
  }

  /** Почему число неверно — по шагу и тому, на что оно похоже (Markdown с $…$) или ''. */
  function whyWrong(p, D, key, k, x, src, lang) {
    const W = WRONG[lang] || WRONG.ru;
    const is = (y) => !!near(x, y, src);
    if (key === 'g') {
      if (D.g.some((y, j) => j !== k && is(y) && !is(D.g[k]))) return W.other;
      if (is(-D.g[k])) return W.sign;
      if (is(D.f0)) return W.fself;
    } else if (key === 'norm') {
      if (is(D.norm * D.norm)) return W.sqrt;
      if (is(D.g.reduce((s, y) => s + Math.abs(y), 0))) return W.abs;
    } else if (key === 'unit') {
      if (is(D.g[k]) && D.norm !== 1) return W.notUnit;
      if (is(-D.unit[k])) return W.down;
    } else if (key === 'dirder') {
      if (is(D.dir.raw)) return W.noNorm(ntex(D.dir.len, lang, 4));
      if (is(-D.dir.dd)) return W.sign;
    } else if (key === 'd') {
      if (is(-D.diff.d[k])) return W.plusEta;
    } else if (key === 'dF') {
      if (is(D.diff.DF)) return W.isDF;
      if (is(-D.diff.dF)) return W.sign;
    } else if (key === 'DF') {
      if (is(D.diff.dF)) return W.isdF;
      if (is(D.diff.f1)) return W.isF1(ntex(D.f0, lang, 4));
      if (is(-D.diff.DF)) return W.sign;
    } else if (key === 'err') {
      if (is(-D.diff.err)) return W.errSign;
    } else if (key === 'ratio') {
      if (Math.abs(x - 3) < 0.3) return W.three;
    }
    return '';
  }

  /** Подсказка об ошибке — с именем функции примера вместо f. */
  const named = (msg, F) => msg.replace(/\\Delta f\b/g, '\\Delta ' + F).replace(/\\nabla f\b/g, '\\nabla ' + F).replace(/\bdf\b/g, 'd' + F).replace(/\bf\(/g, F + '(');

  /**
   * Проверить числа шага: inputs — строки по полям. Ответ: {ok, fields: [{status: correct|approx|wrong|empty|parse,
   * msg, exact}]} — ok, если все поля верны (точно или с точностью до округления).
   */
  function check(p, key, inputs, lang = 'ru') {
    const L = S(lang);
    const D = data(p);
    const st = steps(p, lang).find((s) => s.key === key);
    if (!D || !st) return { ok: false, fields: [] };
    const fields = st.fields.map((fd, k) => {
      const src = String((inputs || [])[k] || '').trim();
      if (!src) return { status: 'empty', msg: L.empty };
      const c = E().compile(src, []);
      if (!c.ok || c.vars.length) return { status: 'parse', msg: L.needNum };
      const x = c.eval({});
      let res = near(x, fd.value, src);
      // во сколько раз уменьшится ошибка: годится и рассуждение «в 9 раз», если на деле ≈ 9
      if (key === 'ratio' && !res && ((Math.abs(fd.value - 9) <= 1 && Math.abs(x - 9) < 1e-9) || Math.abs(x - fd.value) <= 0.03 * Math.abs(fd.value))) res = 'approx';
      if (res === 'exact') return { status: 'correct', msg: L.ok };
      if (res === 'approx') return { status: 'approx', msg: L.approx(num(fd.value, lang, 5)), exact: fd.value };
      const why = whyWrong(p, D, key, k, x, src, lang);
      return { status: 'wrong', msg: why ? named(why, D.F) : L.wrong };
    });
    return { ok: fields.every((r) => r.status === 'correct' || r.status === 'approx'), fields };
  }

  /* ------------------------------- ход и статус ------------------------------- */
  const ptOf = (st) => {
    const pt = st.pt && typeof st.pt === 'object' ? st.pt : (st.pt = {});
    pt.in = pt.in || {};
    pt.ok = pt.ok || {};
    pt.h = pt.h || {};
    return pt;
  };
  /**
   * Сводка шагов для статуса примера: {n, solved — все решены, done — все решены или показаны, shown — хоть один
   * показан, started — хоть что-то вписано или открыто, hints, wrong, filled — все поля заполнены (для контрольной)}.
   */
  function progress(p) {
    const keys = stepKeys(p);
    const pt = (p.st && p.st.pt) || {};
    const ok = pt.ok || {};
    const inp = pt.in || {};
    const sts = steps(p, 'ru');
    const filled = keys.every((k) => {
      const s = sts.find((x) => x.key === k);
      const v = inp[k] || [];
      return s && s.fields.every((_, j) => String(v[j] || '').trim());
    });
    return {
      n: keys.length,
      solved: keys.length > 0 && keys.every((k) => ok[k] === 1),
      done: keys.length > 0 && keys.every((k) => ok[k] === 1 || ok[k] === 2),
      shown: keys.some((k) => ok[k] === 2),
      started: keys.some((k) => ok[k] || (inp[k] || []).some((x) => String(x || '').trim())),
      hints: Object.keys(pt.h || {}).filter((k) => keys.includes(k)).length,
      wrong: Math.max(0, Math.floor(Number(pt.w) || 0)),
      filled,
    };
  }

  /** Контрольная: проверить все шаги по записанным числам; верный — решён, иначе — показан. Ответ — все ли верны. */
  function grade(p, lang = 'ru') {
    const st = p.st || (p.st = {});
    const pt = ptOf(st);
    let all = true;
    for (const key of stepKeys(p)) {
      const r = check(p, key, pt.in[key] || [], lang);
      pt.ok[key] = r.ok ? 1 : 2;
      if (!r.ok) all = false;
    }
    return all;
  }

  /** Очистить ход шагов (решить заново). */
  function reset(st) {
    if (st) delete st.pt;
  }

  /** Ход шагов из файла резервной копии: только известные ключи, строки ограничены. */
  function cleanPt(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    const KEYS = ['g', 'norm', 'unit', 'dirder', 'd', 'dF', 'DF', 'err', 'ratio'];
    const out = { in: {}, ok: {}, h: {} };
    for (const k of KEYS) {
      const a = v.in && Array.isArray(v.in[k]) ? v.in[k] : null;
      if (a) out.in[k] = a.slice(0, 3).map((s) => (typeof s === 'string' ? s.slice(0, 120) : ''));
      if (v.ok && (v.ok[k] === 1 || v.ok[k] === 2)) out.ok[k] = v.ok[k];
      if (v.h && v.h[k]) out.h[k] = 1;
    }
    const w = Math.floor(Number(v.w));
    if (w > 0) out.w = Math.min(1e6, w);
    return out;
  }

  /* --------------------------- тексты для условия, наставника, печати --------------------------- */
  /** Задание примера раздела (для statement в trainer.js). */
  function task(p, lang = 'ru') {
    const L = S(lang).task;
    const pt = pointTex(p, lang);
    if (p.goal === 'grad') return L.grad(p.fn.name, p.fn.args, pt, p.dir ? vecTex(p.dir, lang, 3) : '');
    const st = p.step || {};
    return L.diff(p.fn.name, pt, st.eta ? stepNameL(p, lang) : stepNameL(p, lang) + ' = ' + vecTex(st.d || [], lang, 4), st.eta ? ntex(st.eta, lang, 4) : '');
  }

  /** Строка для наставника: шаги, их состояние и эталонные числа. */
  function ctx(p, lang = 'ru', exam = false) {
    const L = S(lang);
    const pt = (p.st && p.st.pt) || {};
    const list = steps(p, lang).map((s) => {
      const ok = (pt.ok || {})[s.key];
      const tried = (pt.in || {})[s.key] && pt.in[s.key].some((x) => String(x || '').trim());
      const stName = L.ctxSt[ok === 1 ? 'solved' : ok === 2 ? 'shown' : tried ? 'tried' : 'new'];
      const val = s.fields.map((fd) => fd.label + ' = ' + num(fd.value, lang, 5)).join(', ');
      return exam ? s.title.replace(/\$/g, '') + ' — ' + stName : L.ctxStep(s.title.replace(/\$/g, ''), stName, val) + (tried ? ' [' + (pt.in[s.key] || []).join(' | ') + ']' : '');
    });
    return L.ctx(list.join('; '));
  }

  /** Решение шагов одним текстом (Markdown): для печати и решения в едином виде. */
  function solutionMd(p, lang = 'ru') {
    const out = [];
    steps(p, lang).forEach((s, i) => out.push('**' + (i + 1) + '. ' + s.title + '.** ' + s.explain));
    return out.join('\n\n');
  }

  /** Ответы шагов одной строкой TeX (для страницы ответов при печати). */
  function keyTex(p, lang = 'ru') {
    return steps(p, lang).map((s) => s.fields.map((fd) => fd.lhs + ' = ' + ntex(fd.value, lang, 4)).join(',\\ ')).join(';\\quad ');
  }

  /** Поля примера раздела для ссылки и резервной копии (вместе с обычными полями total). */
  function rawOf(p) {
    if (!p || !p.goal) return {};
    const raw = { kind: KIND_OF[p.goal], point: p.point.map((q) => ({ name: q.name, value: q.value, tex: q.tex })) };
    if (p.dir) raw.dir = p.dir.slice();
    if (p.step) raw.step = p.step.eta ? { eta: p.step.eta } : { d: p.step.d.slice() };
    return raw;
  }

  /* ===================================== браузер ===================================== */
  /**
   * Блок «В точке P₀» в карточке примера. o = {lang, exam, field(o) — поле тренажёра (клавиатура, редактор формулы),
   * save(), onChange(full) — пересчитать статус примера (full — всё пройдено: перерисовать карточку)}.
   */
  function mount(p, o) {
    if (!root.document || !p || !p.goal) return null;
    const D = data(p);
    if (!D) return null;
    const lang = o.lang || 'ru';
    const L = S(lang);
    const H = MC.h;
    const icon = (n) => MC.ui.icon(n);
    const st = p.st || (p.st = {});
    const pt = ptOf(st);
    const list = steps(p, lang);
    const exam = !!o.exam;
    const mtext = (tag, attrs, text) => {
      const el = H(tag, attrs);
      el.appendChild(MC.md && MC.md.toElement ? MC.md.toElement(text) : H('span', null, text));
      if (MC.math && MC.math.render) MC.math.render(el);
      return el;
    };
    const tex = (t, display) => {
      const el = H(display ? 'div' : 'span', { class: display ? 'tr-display' : null });
      MC.math.set(el, t, display);
      return el;
    };
    const body = H('div', { class: 'tr-pt-steps' });
    const box = H('section', { class: 'tr-pt', 'data-goal': p.goal, 'aria-label': L.head(pointTex(p, lang)).replace(/\$/g, '') },
      mtext('div', { class: 'tr-reveal-h tr-pt-h' }, L.head(pointTex(p, lang))),
      mtext('div', { class: 'tr-note-small tr-pt-intro' }, exam ? L.examNote : L.intro[p.goal]),
      body);

    function render(focusKey) {
      body.replaceChildren();
      let open = true;
      let firstOpen = null;
      list.forEach((s, i) => {
        if (!open) return;
        const done = pt.ok[s.key] === 1 || pt.ok[s.key] === 2;
        const el = stepEl(s, i, done);
        body.appendChild(el);
        if (!done && !exam) {
          open = false;
          firstOpen = s.key;
          const rest = list.length - i - 1;
          if (rest > 0) body.appendChild(H('p', { class: 'tr-note-small tr-pt-more' }, L.locked(rest)));
        }
      });
      const tab = p.goal === 'diff' && !exam && pt.ok.ratio ? tableEl() : null;
      if (tab) body.appendChild(tab);
      if (!exam && list.every((s) => pt.ok[s.key])) body.appendChild(H('p', { class: 'tr-note-small ok tr-pt-done' }, icon('check'), ' ', L.allOk));
      const fk = focusKey || null;
      if (fk && fk !== true) {
        const inp = body.querySelector('.tr-pt-step[data-key="' + fk + '"] input');
        if (inp) setTimeout(() => inp.isConnected && inp.focus({ preventScroll: false }), 30);
      } else if (fk === true && firstOpen) {
        const inp = body.querySelector('.tr-pt-step[data-key="' + firstOpen + '"] input');
        if (inp) setTimeout(() => inp.isConnected && inp.focus({ preventScroll: false }), 30);
      }
    }

    function stepEl(s, i, done) {
      const ok = pt.ok[s.key];
      const vals = pt.in[s.key] || (pt.in[s.key] = []);
      const status = ok === 1 ? 'solved' : ok === 2 ? 'shown' : 'new';
      const fb = H('div', { class: 'tr-pt-fb', 'aria-live': 'polite' });
      const inputs = s.fields.map((fd, k) => {
        const value = ok === 2 && !String(vals[k] || '').trim() ? num(fd.value, lang, 5) : vals[k] || '';
        const inp = o.field ? o.field({ vars: [], lhs: fd.lhs + ' =', cls: 'tr-input tr-pt-input', value, ph: L.ph, label: fd.label }) : H('input', { class: 'tr-field tr-input tr-pt-input', type: 'text', value, 'aria-label': fd.label });
        inp.setAttribute('inputmode', 'decimal');
        if (done && !exam) inp.readOnly = true;
        inp.addEventListener('input', () => {
          vals[k] = inp.value;
          if (exam) o.onChange(false);
          o.save();
        });
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !exam) {
            e.preventDefault();
            doCheck();
          }
        });
        return inp;
      });
      const rows = s.fields.map((fd, k) => {
        const mark = H('span', { class: 'tr-w-mark', 'aria-hidden': 'true', 'data-m': exam ? '' : status === 'new' ? '' : status }, exam ? '' : status === 'solved' ? icon('check') : status === 'shown' ? icon('book') : '');
        const rowFb = H('div', { class: 'tr-w-fb' });
        const row = H('div', { class: 'tr-w-row tr-krow tr-pt-row' }, tex(fd.lhs + ' ='), H('div', { class: 'tr-w-in' }, inputs[k]._wrap || inputs[k], mark), rowFb);
        row._fb = rowFb;
        row._mark = mark;
        return row;
      });
      function doCheck() {
        const r = check(p, s.key, inputs.map((x) => x.value), lang);
        rows.forEach((row, k) => {
          const f = r.fields[k];
          row._fb.replaceChildren(f ? mtext('span', { class: f.status === 'correct' || f.status === 'approx' ? 'ok' : f.status === 'wrong' ? 'bad' : 'muted' }, f.msg) : '');
          row._mark.dataset.m = f && (f.status === 'correct' || f.status === 'approx') ? 'solved' : f && f.status === 'wrong' ? 'bad' : '';
          row._mark.replaceChildren(f && (f.status === 'correct' || f.status === 'approx') ? icon('check') : f && f.status === 'wrong' ? icon('close') : '');
        });
        if (r.fields.some((f) => f.status === 'empty' || f.status === 'parse')) return;
        st.attempts = st.attempts || 0;
        if (r.ok) {
          pt.ok[s.key] = 1;
          o.save();
          const all = list.every((x) => pt.ok[x.key]);
          o.onChange(all);
          if (!all) render(list[i + 1] ? list[i + 1].key : null);
        } else {
          pt.w = (pt.w || 0) + 1;
          o.save();
          o.onChange(false);
        }
      }
      const actions = [];
      if (!exam && !done) {
        const chk = MC.ui.button(L.check, { kind: 'primary', small: true, icon: 'check' });
        chk.addEventListener('click', doCheck);
        actions.push(chk);
        const hb = H('button', { type: 'button', class: 'tr-step', disabled: pt.h[s.key] ? true : null }, icon('bulb'), L.hint);
        hb.addEventListener('click', () => {
          pt.h[s.key] = 1;
          o.save();
          o.onChange(false);
          render(s.key);
        });
        actions.push(hb);
        const sb = H('button', { type: 'button', class: 'tr-step quiet' }, icon('book'), L.show);
        sb.addEventListener('click', () => {
          if (root.confirm && !root.confirm(L.showConfirm)) return;
          pt.ok[s.key] = 2;
          o.save();
          const all = list.every((x) => pt.ok[x.key]);
          o.onChange(all);
          if (!all) render(list[i + 1] ? list[i + 1].key : null);
        });
        actions.push(sb);
      }
      const head = H('div', { class: 'tr-pt-sh' }, H('span', { class: 'tr-pt-n' }, String(i + 1)), mtext('span', { class: 'tr-pt-title' }, s.title),
        !exam && status === 'solved' ? H('span', { class: 'tr-pt-st ok' }, icon('check')) : !exam && status === 'shown' ? H('span', { class: 'tr-pt-st' }, icon('book')) : null);
      return H('div', { class: 'tr-pt-step', 'data-key': s.key, 'data-status': exam ? 'new' : status },
        head,
        mtext('div', { class: 'tr-pt-text' }, s.text),
        H('div', { class: 'tr-w-rows tr-pt-rows' }, rows),
        !exam && pt.h[s.key] && !done ? H('div', { class: 'tr-reveal tr-pt-hint' }, H('span', { class: 'tr-reveal-h' }, L.hint), mtext('div', null, s.hint)) : null,
        actions.length ? H('div', { class: 'tr-pt-actions' }, actions) : null,
        fb,
        !exam && done ? mtext('div', { class: 'tr-pt-explain' }, (status === 'shown' ? L.shown + ' ' : '') + s.explain) : null);
    }

    function tableEl() {
      const t = table(p, lang);
      if (!t) return null;
      const th = (x) => H('th', { class: 'num' }, tex(x));
      return H('div', { class: 'tr-pt-table' },
        H('span', { class: 'tr-reveal-h' }, t.title),
        mtext('div', { class: 'tr-note-small' }, t.note),
        H('div', { class: 'table-wrap' }, H('table', { class: 'data tr-pt-tab' },
          H('thead', null, H('tr', null, t.cols.map(th), H('th', { class: 'num' }, t.ratioLabel))),
          H('tbody', null, t.rows.map((r) => H('tr', null, r.cells.map((c) => H('td', { class: 'num' }, tex(c))), H('td', { class: 'num' }, r.ratio ? tex(r.ratio) : '')))))));
    }

    render(false);
    box._render = render;
    return box;
  }

  MC.trainerGrad = { GOALS, KIND_OF, SCALES, STR, goalOf, prepare, data, stepKeys, steps, table, check, near, progress, grade, reset, cleanPt, task, ctx, solutionMd, keyTex, rawOf, mount, num };
})(typeof window !== 'undefined' ? window : globalThis);
