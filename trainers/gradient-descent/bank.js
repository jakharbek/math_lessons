/* =====================================================================================
 * Встроенный набор тренажёра «Градиентный спуск»: задачи на случай, когда ИИ-сервер не запущен.
 * Числа задач считает тренажёр (gd.js → data); здесь — только условия. Каждую задачу на трёх языках
 * проверяет tests/js/gdtrainer.test.js: проходит validate, эталон проходит собственную проверку,
 * типичные ошибки узнаются, числа в подписях совпадают с расчётом.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });

  MC.gdBank = [
    /* ------------------------------- шаги спуска ------------------------------- */
    {
      key: 'parabola', kind: 'steps', level: 1, fn: { name: 'f', args: ['x'], expr: 'x^2' }, x0: [4], eta: 0.25, steps: 3, formula: true, verdict: true,
      title: t3('Парабола: шаг 0,25', 'Parabola: step 0.25', 'Parabola: 0,25 qadam'),
      idea: t3('Каждый шаг умножает $x$ на $1 - 2\\eta$ — это видно уже по трём шагам.', 'Each step multiplies $x$ by $1 - 2\\eta$ — three steps already show it.', 'Har bir qadam $x$ ni $1 - 2\\eta$ ga ko‘paytiradi — buni uch qadamdayoq ko‘rish mumkin.'),
    },
    {
      key: 'shifted', kind: 'steps', level: 1, fn: { name: 'f', args: ['x'], expr: 'x^2 - 6x + 10' }, x0: [0], eta: 0.25, steps: 3, formula: true, verdict: true,
      title: t3('Минимум не в нуле', 'The minimum is not at zero', 'Minimum nolda emas'),
      idea: t3('Спуск сам находит минимум $x^* = 3$: расстояние до него каждый шаг уменьшается вдвое.', 'Descent finds the minimum $x^* = 3$ by itself: the distance to it halves at every step.', 'Tushish $x^* = 3$ minimumni o‘zi topadi: unga masofa har qadamda ikki marta kamayadi.'),
    },
    {
      key: 'overshoot', kind: 'steps', level: 1, fn: { name: 'f', args: ['x'], expr: 'x^2' }, x0: [2], eta: 0.75, steps: 3, verdict: true,
      title: t3('Большой шаг: перелёт', 'A large step: overshooting', 'Katta qadam: o‘tib ketish'),
      idea: t3('При $1/L < \\eta < 2/L$ спуск ещё сходится, но перескакивает минимум.', 'For $1/L < \\eta < 2/L$ descent still converges, but jumps over the minimum.', '$1/L < \\eta < 2/L$ da tushish hali yaqinlashadi, lekin minimumdan sakrab o‘tadi.'),
    },
    {
      key: 'blowup', kind: 'steps', level: 1, fn: { name: 'f', args: ['x'], expr: 'x^2' }, x0: [1], eta: 1.1, steps: 3, verdict: true,
      title: t3('Шаг больше порога', 'A step above the threshold', 'Chegaradan katta qadam'),
      idea: t3('При $\\eta > 2/L$ каждый шаг увеличивает расстояние до минимума.', 'For $\\eta > 2/L$ every step increases the distance to the minimum.', '$\\eta > 2/L$ da har bir qadam minimumgacha masofani oshiradi.'),
    },
    {
      key: 'perfect', kind: 'steps', level: 1, fn: { name: 'f', args: ['x'], expr: '(x - 3)^2' }, x0: [0], eta: 0.5, steps: 2, verdict: true,
      title: t3('Идеальный шаг 1/L', 'The perfect step 1/L', 'Ideal qadam 1/L'),
      idea: t3('Для параболы $(x - 3)^2$ кривизна $L = 2$, и шаг $1/L$ попадает в минимум сразу.', 'For the parabola $(x - 3)^2$ the curvature is $L = 2$, and the step $1/L$ lands in the minimum at once.', '$(x - 3)^2$ parabola uchun egrilik $L = 2$, $1/L$ qadam esa darhol minimumga tushadi.'),
    },
    {
      key: 'quartic', kind: 'steps', level: 2, fn: { name: 'f', args: ['x'], expr: 'x^4/4 - x' }, x0: [0], eta: 0.5, steps: 2, formula: true,
      title: t3('Не парабола: $x^4/4 - x$', 'Not a parabola: $x^4/4 - x$', 'Parabola emas: $x^4/4 - x$'),
      idea: t3('Кривизна меняется от точки к точке, поэтому шаги неравные; минимум — в $x = 1$.', 'The curvature changes from point to point, so the steps are unequal; the minimum is at $x = 1$.', 'Egrilik nuqtadan nuqtaga o‘zgaradi, shuning uchun qadamlar teng emas; minimum $x = 1$ da.'),
    },
    {
      key: 'bowl2d', kind: 'steps', level: 2, fn: { name: 'f', args: ['x', 'y'], expr: 'x^2 + 5y^2' }, x0: [1, 1], eta: 0.1, steps: 2, formula: true,
      title: t3('Овраг $x^2 + 5y^2$', 'The ravine $x^2 + 5y^2$', '$x^2 + 5y^2$ jarlik'),
      idea: t3('По крутому направлению $y$ шаг $0{,}1 = 1/L$ сразу попадает на дно, а по пологому $x$ идёт медленно.', 'Along the steep direction $y$ the step $0.1 = 1/L$ reaches the bottom at once, while along the flat $x$ it moves slowly.', 'Tik $y$ yo‘nalishda $0{,}1 = 1/L$ qadam darhol tubga tushadi, yotiq $x$ bo‘yicha esa sekin yuradi.'),
    },
    {
      key: 'ravine', kind: 'steps', level: 2, fn: { name: 'f', args: ['x', 'y'], expr: 'x^2 + 5y^2' }, x0: [2, 1], eta: 0.18, steps: 2, verdict: true,
      title: t3('Метания поперёк оврага', 'Zigzagging across the ravine', 'Jarlik bo‘ylab u yoq-bu yoqqa'),
      idea: t3('По $y$ множитель $1 - 10\\eta = -0{,}8$: точка прыгает со стенки на стенку, по $x$ — плавно идёт к дну.', 'Along $y$ the factor is $1 - 10\\eta = -0.8$: the point jumps from wall to wall, while along $x$ it moves smoothly to the bottom.', '$y$ bo‘yicha ko‘paytuvchi $1 - 10\\eta = -0{,}8$: nuqta devordan devorga sakraydi, $x$ bo‘yicha esa tubga silliq boradi.'),
    },
    {
      key: 'linreg', kind: 'steps', level: 2, fn: { name: 'L', args: ['w', 'b'], expr: '((w + b - 3)^2 + (2w + b - 5)^2)/2' }, x0: [0, 0], eta: 0.1, steps: 2, formula: true,
      title: t3('Линейная регрессия по двум точкам', 'Linear regression on two points', 'Ikki nuqta bo‘yicha chiziqli regressiya'),
      story: t3('Модель $\\hat y = w x + b$ подгоняем под точки $(1;\\ 3)$ и $(2;\\ 5)$; потери — половина суммы квадратов остатков.', 'We fit the model $\\hat y = w x + b$ to the points $(1,\\ 3)$ and $(2,\\ 5)$; the loss is half the sum of squared residuals.', '$\\hat y = w x + b$ modelini $(1;\\ 3)$ va $(2;\\ 5)$ nuqtalarga moslaymiz; yo‘qotish — qoldiqlar kvadratlari yig‘indisining yarmi.'),
      idea: t3('Так обучается настоящая модель: градиент — сумма вкладов объектов, шаг — против него.', 'This is how a real model learns: the gradient is the sum of the objects’ contributions, the step goes against it.', 'Haqiqiy model shunday o‘rganadi: gradiyent — obyektlar hissalari yig‘indisi, qadam — unga qarshi.'),
    },
    {
      key: 'banana', kind: 'steps', level: 3, fn: { name: 'f', args: ['x', 'y'], expr: '(1 - x)^2 + 5(y - x^2)^2' }, x0: [0, 0], eta: 0.05, steps: 2, formula: true,
      title: t3('«Банан» Розенброка', 'Rosenbrock’s “banana”', 'Rozenbrok «banani»'),
      idea: t3('Невыпуклая функция с изогнутым дном: градиент смотрит не на минимум $(1;\\ 1)$, а поперёк дна.', 'A non-convex function with a curved bottom: the gradient points across the valley, not at the minimum $(1,\\ 1)$.', 'Tubi egilgan qavariq bo‘lmagan funksiya: gradiyent $(1;\\ 1)$ minimumga emas, tub bo‘ylab ko‘ndalang qaraydi.'),
    },
    {
      key: 'logistic', kind: 'steps', level: 3, fn: { name: 'f', args: ['z'], expr: 'ln(1 + exp(-z))' }, x0: [0], eta: 2, steps: 2, formula: true,
      title: t3('Логистические потери', 'Logistic loss', 'Logistik yo‘qotish'),
      story: t3('Потери логистической регрессии на одном объекте как функция отступа $z$.', 'The loss of logistic regression on one object as a function of the margin $z$.', 'Bitta obyektdagi logistik regressiya yo‘qotishi $z$ chekinishning funksiyasi sifatida.'),
      idea: t3('$f\'(z) = \\sigma(z) - 1$; минимума нет, градиент стремится к нулю, и шаги становятся всё короче.', '$f\'(z) = \\sigma(z) - 1$; there is no minimum, the gradient tends to zero and the steps get ever shorter.', '$f\'(z) = \\sigma(z) - 1$; minimum yo‘q, gradiyent nolga intiladi va qadamlar tobora qisqaradi.'),
    },

    /* ------------------------------- шаг и скорость ------------------------------- */
    {
      key: 'rate1d', kind: 'rate', level: 1, fn: { name: 'f', args: ['x'], expr: '3x^2' }, x0: [1], eta: 0.25, ask: ['curv', 'thr', 'q', 'count', 'verdict'], digits: 3, countFor: 'eta',
      title: t3('Порог шага для $3x^2$', 'The step threshold for $3x^2$', '$3x^2$ uchun qadam chegarasi'),
      idea: t3('$L = 6$: порог $2/L = 1/3$, а шаг $0{,}25$ даёт множитель $|1 - 1{,}5| = 0{,}5$.', '$L = 6$: the threshold is $2/L = 1/3$, and the step $0.25$ gives the factor $|1 - 1.5| = 0.5$.', '$L = 6$: chegara $2/L = 1/3$, $0{,}25$ qadam esa $|1 - 1{,}5| = 0{,}5$ ko‘paytuvchini beradi.'),
    },
    {
      key: 'rate-ravine', kind: 'rate', level: 2, fn: { name: 'f', args: ['x', 'y'], expr: 'x^2 + 5y^2' }, x0: [2, 1], eta: 0.18, ask: ['curv', 'thr', 'q', 'count'], digits: 3,
      title: t3('Овраг из урока 6.1', 'The ravine from lesson 6.1', '6.1-darsdagi jarlik'),
      idea: t3('Почему в овраге порог $\\eta < 0{,}2$ и сколько шагов нужно лучшему шагу.', 'Why the ravine has the threshold $\\eta < 0.2$ and how many steps the best step needs.', 'Nega jarlikda chegara $\\eta < 0{,}2$ va eng yaxshi qadamga nechta qadam kerak.'),
    },
    {
      key: 'rate-k25', kind: 'rate', level: 2, fn: { name: 'f', args: ['x', 'y'], expr: '0.5(x^2 + 25y^2)' }, x0: [-4, 1], eta: 0.04, ask: ['curv', 'thr', 'q', 'count', 'verdict'], digits: 6,
      title: t3('Таблица из урока 6.3: $\\kappa = 25$', 'The table from lesson 6.3: $\\kappa = 25$', '6.3-dars jadvali: $\\kappa = 25$'),
      idea: t3('Шаг $1/L = 0{,}04$ против лучшего $\\frac{2}{26}$: 338 шагов против 173 на $10^{-6}$.', 'The step $1/L = 0.04$ against the best $\\frac{2}{26}$: 338 steps against 173 for $10^{-6}$.', '$1/L = 0{,}04$ qadam eng yaxshi $\\frac{2}{26}$ ga qarshi: $10^{-6}$ uchun 338 ga qarshi 173 qadam.'),
    },
    {
      key: 'rate-rotated', kind: 'rate', level: 3, fn: { name: 'f', args: ['x', 'y'], expr: 'x^2 + x*y + y^2' }, x0: [1, 0], eta: 0.6, ask: ['curv', 'thr', 'q', 'count', 'verdict'], digits: 3,
      title: t3('Повёрнутая чаша', 'A rotated bowl', 'Burilgan kosa'),
      idea: t3('Оси чаши не совпадают с осями координат: $L$ и $\\mu$ — собственные значения гессиана, а не коэффициенты.', 'The axes of the bowl are not the coordinate axes: $L$ and $\\mu$ are eigenvalues of the Hessian, not coefficients.', 'Kosa o‘qlari koordinata o‘qlari bilan mos emas: $L$ va $\\mu$ — koeffitsiyentlar emas, gessianning xos qiymatlari.'),
    },
    {
      key: 'rate-scale', kind: 'rate', level: 3, fn: { name: 'L', args: ['w', 'b'], expr: '50w^2 + 0.5b^2' }, x0: [1, 1], eta: 0.025, ask: ['curv', 'thr', 'count', 'verdict'], digits: 6,
      title: t3('Признаки в разных масштабах', 'Features on different scales', 'Turli masshtabdagi belgilar'),
      story: t3('Вес $w$ стоит при признаке в метрах, сдвиг $b$ — при единичном признаке: кривизны отличаются в 100 раз.', 'The weight $w$ multiplies a feature in metres, the bias $b$ a unit feature: the curvatures differ 100 times.', '$w$ vazn metrdagi belgi oldida, $b$ siljish — birlik belgi oldida: egriliklar 100 marta farq qiladi.'),
      idea: t3('$\\kappa = 100$: лучшему постоянному шагу нужно около 691 шага на $10^{-6}$ — вот зачем нормируют признаки.', '$\\kappa = 100$: the best constant step needs about 691 steps for $10^{-6}$ — this is why features are normalised.', '$\\kappa = 100$: eng yaxshi o‘zgarmas qadamga $10^{-6}$ uchun 691 ga yaqin qadam kerak — belgilar shuning uchun normallanadi.'),
    },

    /* ------------------------------- инерция ------------------------------- */
    {
      key: 'hb-1d', kind: 'momentum', level: 2, method: 'hb', fn: { name: 'f', args: ['x'], expr: 'x^2' }, x0: [1], eta: 0.25, beta: 0.5, steps: 3,
      title: t3('Тяжёлый шарик на параболе', 'The heavy ball on a parabola', 'Paraboladagi og‘ir sharcha'),
      idea: t3('Инерция проносит шарик через минимум: на третьем шаге $x$ становится отрицательным.', 'Momentum carries the ball through the minimum: at the third step $x$ becomes negative.', 'Inersiya sharchani minimumdan o‘tkazib yuboradi: uchinchi qadamda $x$ manfiy bo‘ladi.'),
    },
    {
      key: 'hb-theory', kind: 'momentum', level: 2, method: 'hb', theory: true, fn: { name: 'f', args: ['x', 'y'], expr: '0.5(x^2 + 9y^2)' }, x0: [2, 1], steps: 2,
      title: t3('Параметры по теореме 6: $\\kappa = 9$', 'Parameters from Theorem 6: $\\kappa = 9$', '6-teorema bo‘yicha parametrlar: $\\kappa = 9$'),
      idea: t3('$\\rho = \\frac{\\sqrt9 - 1}{\\sqrt9 + 1} = 0{,}5$ против $\\frac{\\kappa - 1}{\\kappa + 1} = 0{,}8$ у спуска.', '$\\rho = \\frac{\\sqrt9 - 1}{\\sqrt9 + 1} = 0.5$ against $\\frac{\\kappa - 1}{\\kappa + 1} = 0.8$ for descent.', '$\\rho = \\frac{\\sqrt9 - 1}{\\sqrt9 + 1} = 0{,}5$, tushishda esa $\\frac{\\kappa - 1}{\\kappa + 1} = 0{,}8$.'),
    },
    {
      key: 'nag-1d', kind: 'momentum', level: 3, method: 'nag', fn: { name: 'f', args: ['x'], expr: 'x^2' }, x0: [2], eta: 0.25, beta: 0.5, steps: 2,
      title: t3('Нестеров: взгляд вперёд', 'Nesterov: looking ahead', 'Nesterov: oldinga qarash'),
      idea: t3('Градиент считается не в $x_t$, а там, куда шарик донесёт инерция.', 'The gradient is computed not at $x_t$, but where momentum will carry the ball.', 'Gradiyent $x_t$ da emas, sharchani inersiya olib boradigan joyda hisoblanadi.'),
    },
    {
      key: 'nag-2d', kind: 'momentum', level: 3, method: 'nag', fn: { name: 'f', args: ['x', 'y'], expr: 'x^2 + 5y^2' }, x0: [1, 1], eta: 0.1, beta: 0.5, steps: 2, formula: true,
      title: t3('Нестеров в овраге', 'Nesterov in the ravine', 'Jarlikda Nesterov'),
      idea: t3('Сравните с задачей «Овраг $x^2 + 5y^2$»: те же старт и шаг, но второй шаг уходит дальше вдоль дна.', 'Compare with the problem “The ravine $x^2 + 5y^2$”: the same start and step, but the second step goes further along the bottom.', '«$x^2 + 5y^2$ jarlik» masalasi bilan solishtiring: boshlanish va qadam bir xil, lekin ikkinchi qadam tub bo‘ylab uzoqroq boradi.'),
    },

    /* ------------------------------- Армихо ------------------------------- */
    {
      key: 'armijo-1d', kind: 'armijo', level: 2, fn: { name: 'f', args: ['x'], expr: 'x^2' }, x0: [3], armijo: { eta0: 1, shrink: 0.5, c: 0.25 },
      title: t3('Армихо на параболе', 'Armijo on a parabola', 'Paraboladagi Armixo'),
      idea: t3('Шаг $1$ перелетает в $-3$ и не уменьшает $f$; половина шага попадает точно в минимум.', 'The step $1$ jumps to $-3$ and does not decrease $f$; half the step lands exactly in the minimum.', '$1$ qadam $-3$ ga sakraydi va $f$ ni kamaytirmaydi; yarim qadam aynan minimumga tushadi.'),
    },
    {
      key: 'armijo-ravine', kind: 'armijo', level: 3, fn: { name: 'f', args: ['x', 'y'], expr: 'x^2 + 5y^2' }, x0: [1, 1], armijo: { eta0: 0.25, shrink: 0.5, c: 0.5 },
      title: t3('Армихо в овраге', 'Armijo in the ravine', 'Jarlikda Armixo'),
      idea: t3('Без знания $L$ поиск находит шаг $0{,}0625$; теория гарантирует не меньше $\\min(\\eta_0,\\ 2\\beta(1 - c)/L) = 0{,}05$.', 'Without knowing $L$ the search finds the step $0.0625$; the theory guarantees at least $\\min(\\eta_0,\\ 2\\beta(1 - c)/L) = 0.05$.', '$L$ ni bilmasdan izlash $0{,}0625$ qadamni topadi; nazariya kamida $\\min(\\eta_0,\\ 2\\beta(1 - c)/L) = 0{,}05$ ni kafolatlaydi.'),
    },
    {
      key: 'armijo-banana', kind: 'armijo', level: 3, fn: { name: 'f', args: ['x', 'y'], expr: '(1 - x)^2 + 5(y - x^2)^2' }, x0: [-1, 1], armijo: { eta0: 1, shrink: 0.5, c: 0.25 }, formula: true,
      title: t3('Армихо на «банане»', 'Armijo on the “banana”', '«Banan»da Armixo'),
      idea: t3('На невыпуклой функции $L$ неизвестна, а поиск с возвратом работает: второй пробой точка попадает прямо в минимум $(1;\\ 1)$.', 'On a non-convex function $L$ is unknown, yet backtracking works: with the second trial the point lands right in the minimum $(1,\\ 1)$.', 'Qavariq bo‘lmagan funksiyada $L$ noma’lum, lekin qaytish bilan izlash ishlaydi: ikkinchi sinovda nuqta to‘ppa-to‘g‘ri $(1;\\ 1)$ minimumga tushadi.'),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
