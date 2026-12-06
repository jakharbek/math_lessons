/* =====================================================================================
 * Анимация примера «Полный дифференциал» в «Едином виде»: все переменные сразу.
 *
 * «Пример»: точка P₀ и срезы поверхности через неё по каждой переменной (точки бегут по всем срезам сразу), линия
 * уровня через P₀, таблица значений функции двух переменных — та же карта числами.
 * «Решение»: звенья (общие для всех частных производных), касательные к срезам — все частные производные в P₀
 * сразу, касательная плоскость и градиент ∇f (сумма двух составляющих, перпендикулярен линии уровня), смысл полного
 * дифференциала — ΔF ≈ dF при уменьшении шага, и проверка градиента в нескольких точках разностными производными.
 *
 * Виды: «2D» — карта сверху (тепловая карта и линии уровня) и графики срезов; «3D» — поверхность (MC.Plot3D) со
 * срезами, касательной плоскостью и ∇f на дне; «Граф» — граф вычислений со входами для всех переменных: один прямой
 * проход считает значение, один обратный — сразу все частные производные (на каждом входе своя).
 *
 * Данные — чистые функции totalAnimData и totalGraph (tests/js/animtotal.test.js проверяет каждый пример набора на трёх
 * языках), рисунок — mount(problem, {lang, done, …}) с тем же движком, что у анимации примера (anim.js).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const E = () => MC.expr;
  const TR = () => MC.trainer.chainRule._pure;
  const H = (...a) => MC.h(...a);

  const STR = {
    ru: {
      title: 'Анимация', kicker: 'все переменные сразу', toggle: 'Показать или скрыть анимацию',
      tabs: { example: 'Пример', solution: 'Решение' },
      views: { '2d': '2D', '3d': '3D', graph: 'Граф' }, viewAria: 'Вид анимации',
      play: 'Пуск', pause: 'Пауза', restart: 'Сначала', scrub: 'Ход анимации',
      locked: 'Анимация решения откроется, когда все частные производные найдены или решение показано.',
      noGraph: 'Граф для этой функции слишком большой — смотрите 2D и 3D.',
      stages: { slices: 'Срезы', level: 'Линия уровня', table: 'Таблица', links: 'Звенья', partials: 'Частные', plane: 'Плоскость и ∇', diff: 'dF ≈ ΔF', check: 'Проверка' },
      cap: {
        flat: {
          slices: 'Точка $P_0$ и срезы через неё: закрепляем все переменные, кроме одной, — по каждой переменной получается функция одной переменной. Точки бегут по всем срезам сразу.',
          level: (F) => 'Линия уровня через $P_0$ — все точки, где $' + F + '$ такая же, как в $P_0$. Остальные линии уровня — как горизонтали на карте: чем гуще, тем круче склон.',
          table: (a, b) => 'Таблица — та же поверхность числами: столбцы — значения $' + a + '$, строки — $' + b + '$ (сверху большие, как на карте). Каждая клетка — точка на рисунке.',
          links: 'Шаг 1. Звенья общие для всех частных производных: от переменных зависит только нижнее звено, и у него своя частная производная по каждой переменной.',
          linksSep: 'Шаг 1. Частная производная по каждой переменной — по своей цепочке звеньев.',
          partials: 'Шаг 2. Частные производные — наклоны касательных к срезам. Все они в точке $P_0$ появляются сразу: у каждой переменной своя касательная.',
          plane: (F) => 'Шаг 3. Касательные к срезам задают касательную плоскость, её наклоны — частные производные. Градиент $\\nabla ' + F + '$ — сумма составляющих по осям: он показывает направление самого быстрого роста и перпендикулярен линии уровня.',
          diff: (F) => 'Шаг 4. Смысл полного дифференциала: при малом шаге приращение $\\Delta ' + F + '$ почти равно $d' + F + '$ — подъёму по касательной плоскости. Шаг уменьшается — разница $\\Delta ' + F + ' - d' + F + '$ убывает как квадрат шага.',
          check: 'Шаг 5. Проверка в нескольких точках: каждая частная производная из ответа совпадает с разностной производной. Стрелка — градиент в точке.',
        },
        graph: {
          slices: 'Граф вычислений: у каждой переменной свой вход. Прямой проход от входов к функции считает значение в точке $P_0$.',
          level: 'Все входы работают одновременно: одно значение функции зависит от всех переменных сразу.',
          table: 'Клетки таблицы — прямые проходы графа при разных значениях входов.',
          links: 'Шаг 1. Прямой проход: от всех входов к функции считаем значение каждого звена.',
          linksSep: 'Шаг 1. Прямой проход: от всех входов к функции считаем значение каждого узла.',
          partials: 'Шаг 2. Обратный проход — один на все переменные: от функции к входам умножаем производные звеньев, и на каждом входе сразу получается своя частная производная. Так считают градиент в нейросетях.',
          plane: (F) => 'Шаг 3. Числа на входах — компоненты градиента $\\nabla ' + F + '$; из них собирается $d' + F + '$.',
          diff: (F) => 'Шаг 4. Смысл $d' + F + '$: при малых шагах входов приращение функции $\\Delta ' + F + '$ почти равно $d' + F + '$.',
          check: 'Шаг 5. В каждой строке таблицы обратный проход даёт те же числа, что разностные производные.',
        },
      },
      fixed: (list) => 'Карта и поверхность — по двум первым переменным, остальные закреплены: ' + list + '.',
      point: (pt) => 'Точка $P_0 = ' + pt + '$.',
      gradTitle: 'градиент', sliceOf: (v) => 'срез по $' + v + '$', tangentOf: (v) => 'касательная по $' + v + '$', level: 'линия уровня через $P_0$',
      plane: 'касательная плоскость', step: 'шаг $(dx; dy)$',
      cols: { quotient: 'разн.', quotientTitle: 'Разностная производная (f(x+h) − f(x−h)) / 2h при малом h — определение производной числом', diff: 'Разница' },
      mapAria: (F) => 'Карта линий уровня функции ' + F, sliceAria: (v) => 'Срез по переменной ' + v, space: 'Поверхность и срезы, рисунок можно вращать',
      rotate: 'Поверните рисунок мышью или пальцем; двойной щелчок — исходный вид.', graphAria: 'Граф вычислений со входами для всех переменных',
      tableAria: 'Таблица значений', diffAria: 'Полный дифференциал и приращение', checkAria: 'Проверка градиента',
      input: 'вход',
    },
    en: {
      title: 'Animation', kicker: 'all variables at once', toggle: 'Show or hide the animation',
      tabs: { example: 'Problem', solution: 'Solution' },
      views: { '2d': '2D', '3d': '3D', graph: 'Graph' }, viewAria: 'Animation view',
      play: 'Play', pause: 'Pause', restart: 'Restart', scrub: 'Animation progress',
      locked: 'The solution animation opens when all partial derivatives are found or the solution is shown.',
      noGraph: 'The graph of this function is too big — see 2D and 3D.',
      stages: { slices: 'Slices', level: 'Level curve', table: 'Table', links: 'Links', partials: 'Partials', plane: 'Plane and ∇', diff: 'dF ≈ ΔF', check: 'Check' },
      cap: {
        flat: {
          slices: 'The point $P_0$ and the slices through it: fix all variables but one, and for every variable a function of one variable remains. The points run along all slices at once.',
          level: (F) => 'The level curve through $P_0$ is all points where $' + F + '$ is the same as at $P_0$. The other level curves are like contour lines on a map: the denser, the steeper.',
          table: (a, b) => 'The table is the same surface as numbers: columns are values of $' + a + '$, rows are values of $' + b + '$ (larger on top, as on the map). Every cell is a point in the picture.',
          links: 'Step 1. The links are shared by all partial derivatives: only the bottom link depends on the variables, and it has its own partial derivative for every variable.',
          linksSep: 'Step 1. The partial derivative in every variable goes by its own chain of links.',
          partials: 'Step 2. The partial derivatives are the slopes of the tangents to the slices. All of them at $P_0$ appear at once: every variable has its own tangent.',
          plane: (F) => 'Step 3. The tangents to the slices span the tangent plane, and its slopes are the partial derivatives. The gradient $\\nabla ' + F + '$ is the sum of its components along the axes: it points in the direction of fastest growth and is perpendicular to the level curve.',
          diff: (F) => 'Step 4. The meaning of the total differential: for a small step the increment $\\Delta ' + F + '$ is almost $d' + F + '$, the rise along the tangent plane. As the step shrinks, the difference $\\Delta ' + F + ' - d' + F + '$ falls like the square of the step.',
          check: 'Step 5. A check at several points: every partial derivative from the answer equals the difference quotient. The arrow is the gradient at the point.',
        },
        graph: {
          slices: 'The computational graph: every variable has its own input. The forward pass from the inputs to the function computes the value at $P_0$.',
          level: 'All inputs work at the same time: one value of the function depends on all variables at once.',
          table: 'The cells of the table are forward passes of the graph for different input values.',
          links: 'Step 1. Forward pass: from all inputs to the function we compute the value of every link.',
          linksSep: 'Step 1. Forward pass: from all inputs to the function we compute the value of every node.',
          partials: 'Step 2. One backward pass for all variables: from the function to the inputs we multiply the link derivatives, and every input gets its own partial derivative at once. This is how gradients are computed in neural networks.',
          plane: (F) => 'Step 3. The numbers at the inputs are the components of the gradient $\\nabla ' + F + '$, and $d' + F + '$ is built from them.',
          diff: (F) => 'Step 4. The meaning of $d' + F + '$: for small steps of the inputs the increment $\\Delta ' + F + '$ is almost $d' + F + '$.',
          check: 'Step 5. In every row of the table the backward pass gives the same numbers as the difference quotients.',
        },
      },
      fixed: (list) => 'The map and the surface use the first two variables; the others are fixed: ' + list + '.',
      point: (pt) => 'The point $P_0 = ' + pt + '$.',
      gradTitle: 'gradient', sliceOf: (v) => 'slice in $' + v + '$', tangentOf: (v) => 'tangent in $' + v + '$', level: 'level curve through $P_0$',
      plane: 'tangent plane', step: 'step $(dx, dy)$',
      cols: { quotient: 'diff.', quotientTitle: 'Difference quotient (f(x+h) − f(x−h)) / 2h for small h — the definition of the derivative as a number', diff: 'Difference' },
      mapAria: (F) => 'Level-curve map of ' + F, sliceAria: (v) => 'Slice in the variable ' + v, space: 'Surface and slices; the picture can be rotated',
      rotate: 'Rotate the picture with the mouse or a finger; double-click resets the view.', graphAria: 'Computational graph with inputs for all variables',
      tableAria: 'Table of values', diffAria: 'Total differential and increment', checkAria: 'Gradient check',
      input: 'input',
    },
    uz: {
      title: 'Animatsiya', kicker: 'barcha o‘zgaruvchilar birdaniga', toggle: 'Animatsiyani ko‘rsatish yoki yashirish',
      tabs: { example: 'Misol', solution: 'Yechim' },
      views: { '2d': '2D', '3d': '3D', graph: 'Graf' }, viewAria: 'Animatsiya ko‘rinishi',
      play: 'Boshlash', pause: 'To‘xtatish', restart: 'Boshidan', scrub: 'Animatsiya borishi',
      locked: 'Yechim animatsiyasi barcha xususiy hosilalar topilganda yoki yechim ko‘rsatilganda ochiladi.',
      noGraph: 'Bu funksiyaning grafi juda katta — 2D va 3D ni ko‘ring.',
      stages: { slices: 'Kesimlar', level: 'Sath chizig‘i', table: 'Jadval', links: 'Bo‘g‘inlar', partials: 'Xususiy', plane: 'Tekislik va ∇', diff: 'dF ≈ ΔF', check: 'Tekshirish' },
      cap: {
        flat: {
          slices: '$P_0$ nuqta va undan o‘tuvchi kesimlar: bittasidan boshqa barcha o‘zgaruvchilarni qotiramiz — har bir o‘zgaruvchi bo‘yicha bir o‘zgaruvchili funksiya qoladi. Nuqtalar barcha kesimlar bo‘ylab birdaniga yuguradi.',
          level: (F) => '$P_0$ dan o‘tuvchi sath chizig‘i — $' + F + '$ qiymati $P_0$ dagidek bo‘lgan barcha nuqtalar. Qolgan sath chiziqlari — xaritadagi gorizontallar kabi: qancha zich bo‘lsa, qiyalik shuncha tik.',
          table: (a, b) => 'Jadval — o‘sha sirt sonlarda: ustunlar — $' + a + '$ qiymatlari, qatorlar — $' + b + '$ (xaritadagidek, yuqorida kattalari). Har bir katak — rasmdagi nuqta.',
          links: '1-qadam. Bo‘g‘inlar barcha xususiy hosilalar uchun umumiy: o‘zgaruvchilarga faqat pastki bo‘g‘in bog‘liq, uning har bir o‘zgaruvchi bo‘yicha o‘z xususiy hosilasi bor.',
          linksSep: '1-qadam. Har bir o‘zgaruvchi bo‘yicha xususiy hosila — o‘z bo‘g‘inlar zanjiri bo‘yicha.',
          partials: '2-qadam. Xususiy hosilalar — kesimlarga urinmalarning qiyaliklari. $P_0$ nuqtada ularning hammasi birdaniga paydo bo‘ladi: har bir o‘zgaruvchining o‘z urinmasi bor.',
          plane: (F) => '3-qadam. Kesimlarga urinmalar urinma tekislikni beradi, uning qiyaliklari — xususiy hosilalar. $\\nabla ' + F + '$ gradiyent — o‘qlar bo‘yicha tashkil etuvchilar yig‘indisi: u eng tez o‘sish yo‘nalishini ko‘rsatadi va sath chizig‘iga perpendikulyar.',
          diff: (F) => '4-qadam. To‘liq differensialning ma’nosi: kichik qadamda $\\Delta ' + F + '$ orttirma $d' + F + '$ ga — urinma tekislik bo‘ylab ko‘tarilishga deyarli teng. Qadam kichrayadi — $\\Delta ' + F + ' - d' + F + '$ farq qadamning kvadratidek kamayadi.',
          check: '5-qadam. Bir necha nuqtada tekshirish: javobdagi har bir xususiy hosila ayirmali hosilaga teng. Strelka — nuqtadagi gradiyent.',
        },
        graph: {
          slices: 'Hisoblash grafi: har bir o‘zgaruvchining o‘z kirishi bor. Kirishlardan funksiyagacha to‘g‘ri o‘tish $P_0$ nuqtadagi qiymatni hisoblaydi.',
          level: 'Barcha kirishlar bir vaqtda ishlaydi: funksiyaning bitta qiymati barcha o‘zgaruvchilarga birdaniga bog‘liq.',
          table: 'Jadval kataklari — kirishlarning turli qiymatlarida grafning to‘g‘ri o‘tishlari.',
          links: '1-qadam. To‘g‘ri o‘tish: barcha kirishlardan funksiyagacha har bir bo‘g‘inning qiymatini hisoblaymiz.',
          linksSep: '1-qadam. To‘g‘ri o‘tish: barcha kirishlardan funksiyagacha har bir tugunning qiymatini hisoblaymiz.',
          partials: '2-qadam. Barcha o‘zgaruvchilar uchun bitta teskari o‘tish: funksiyadan kirishlarga bo‘g‘inlar hosilalarini ko‘paytiramiz va har bir kirishda birdaniga o‘z xususiy hosilasi hosil bo‘ladi. Neyron tarmoqlarda gradiyent shunday hisoblanadi.',
          plane: (F) => '3-qadam. Kirishlardagi sonlar — $\\nabla ' + F + '$ gradiyentning tashkil etuvchilari; $d' + F + '$ ulardan yig‘iladi.',
          diff: (F) => '4-qadam. $d' + F + '$ ning ma’nosi: kirishlarning kichik qadamlarida $\\Delta ' + F + '$ orttirma $d' + F + '$ ga deyarli teng.',
          check: '5-qadam. Jadvalning har bir qatorida teskari o‘tish ayirmali hosilalar bilan bir xil sonlarni beradi.',
        },
      },
      fixed: (list) => 'Xarita va sirt — birinchi ikki o‘zgaruvchi bo‘yicha, qolganlari qotirilgan: ' + list + '.',
      point: (pt) => '$P_0 = ' + pt + '$ nuqta.',
      gradTitle: 'gradiyent', sliceOf: (v) => '$' + v + '$ bo‘yicha kesim', tangentOf: (v) => '$' + v + '$ bo‘yicha urinma', level: '$P_0$ dan o‘tuvchi sath chizig‘i',
      plane: 'urinma tekislik', step: '$(dx; dy)$ qadam',
      cols: { quotient: 'ayirm.', quotientTitle: 'Ayirmali hosila (f(x+h) − f(x−h)) / 2h kichik h da — hosilaning son bilan ta’rifi', diff: 'Farq' },
      mapAria: (F) => F + ' funksiyaning sath chiziqlari xaritasi', sliceAria: (v) => v + ' o‘zgaruvchi bo‘yicha kesim', space: 'Sirt va kesimlar, rasmni aylantirish mumkin',
      rotate: 'Rasmni sichqoncha yoki barmoq bilan aylantiring; ikki marta bosish — boshlang‘ich ko‘rinish.', graphAria: 'Barcha o‘zgaruvchilar uchun kirishli hisoblash grafi',
      tableAria: 'Qiymatlar jadvali', diffAria: 'To‘liq differensial va orttirma', checkAria: 'Gradiyentni tekshirish',
      input: 'kirish',
    },
  };
  const S = (lang) => STR[lang] || STR.ru;

  /* ------------------------------------ числа ------------------------------------ */
  function fmt(x, lang, d = 4) {
    const prev = MC.lang;
    MC.lang = lang;
    try {
      return MC.util && MC.util.fmt ? MC.util.fmt(x, d) : String(Number(x.toFixed(d)));
    } finally {
      MC.lang = prev;
    }
  }
  const texNum = (x, lang, d = 4) => fmt(x, lang, d).replace(/,/g, '{,}').replace(/−/g, '-');
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  /** Малое число без «e»: 5,6·10⁻⁵ (две значащие цифры); обычное — как fmt. */
  function small(x, lang, d = 4) {
    if (!E().finite(x)) return '—';
    if (x === 0 || Math.abs(x) >= 1e-3) return fmt(x, lang, d);
    const e = Math.floor(Math.log10(Math.abs(x)));
    const m = x / Math.pow(10, e);
    return fmt(Math.round(m * 10) / 10, lang, 1) + '·10' + String(e).split('').map((c) => SUP[c]).join('');
  }
  const smallTex = (x, lang, d = 4) => {
    if (!E().finite(x) || x === 0 || Math.abs(x) >= 1e-3) return texNum(x, lang, d);
    const e = Math.floor(Math.log10(Math.abs(x)));
    return texNum(Math.round((x / Math.pow(10, e)) * 10) / 10, lang, 1) + '\\cdot 10^{' + e + '}';
  };
  const sepOf = (lang) => (lang === 'en' ? ',\\ ' : ';\\ ');
  const ptTex = (vals, lang, d = 3) => '(' + vals.map((v) => texNum(v, lang, d)).join(sepOf(lang)) + ')';
  function niceStep(span, count) {
    const raw = span / Math.max(1, count);
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const err = raw / pow;
    return (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * pow;
  }
  function rangeOf(vals, pad = 0.1) {
    const v = vals.filter((x) => E().finite(x)).sort((a, b) => a - b);
    if (!v.length) return null;
    let lo = v[Math.floor(v.length * 0.03)];
    let hi = v[Math.min(v.length - 1, Math.ceil(v.length * 0.97))];
    if (!(hi - lo > 1e-9)) {
      lo -= 1;
      hi += 1;
    }
    const m = (hi - lo) * pad;
    return [lo - m, hi + m];
  }
  /** Круглые значения внутри отрезка (не больше max), точка x0 — всегда. */
  function niceGrid(r, x0, max = 7) {
    const span = r[1] - r[0];
    const list = (step) => {
      const out = [];
      for (let x = Math.ceil(r[0] / step - 1e-9) * step; x <= r[1] + 1e-9; x += step) out.push(Math.abs(x) < step * 1e-9 ? 0 : +x.toPrecision(10));
      return out;
    };
    // самый частый круглый шаг, при котором значений не больше max
    let xs = list(niceStep(span, 2));
    for (let c = 3; c <= 2 * max; c++) {
      const ys = list(niceStep(span, c));
      if (ys.length <= max && ys.length > xs.length) xs = ys;
    }
    if (Number.isFinite(x0) && !xs.some((x) => Math.abs(x - x0) < 1e-9)) {
      // точка задачи — вместо ближайшего значения, чтобы клеток не стало больше
      let k = 0;
      xs.forEach((x, i) => Math.abs(x - x0) < Math.abs(xs[k] - x0) && (k = i));
      if (xs.length >= max) xs[k] = x0;
      else xs.push(x0);
    }
    return xs.sort((p, q) => p - q);
  }

  /* ------------------------------------ данные ------------------------------------ */
  /**
   * Всё, что нужно рисунку и таблицам «Единого вида» (null — пример не «полный дифференциал»):
   * {F, args, a, b, rest, P0, s0 — scope точки, f0, g0 — градиент в P₀, X, Y, z, levels, f2(x, y), fs(scope), grads(scope),
   *  slices: [{v, x, pts, y}], grid: {as, bs, cells}, steps: {common, groups: [[tex…]…], items}, diff: {cols, rows},
   *  check: {cols, rows}, gmax}.
   */
  function totalAnimData(p, lang = 'ru') {
    if (!p || p.kind !== 'total' || !Array.isArray(p.parts) || p.fn.args.length < 2) return null;
    const T = TR();
    const args = p.fn.args;
    const F = p.fn.name;
    const fc = E().compile(p.fn.expr, args);
    const gc = p.parts.map((q) => E().compile(q.answer.expr, args));
    if (!fc.ok || !gc.every((c) => c.ok)) return null;
    const range = (n) => {
      const r = p.vars.find((q) => q.name === n) || { min: -2, max: 2 };
      return [r.min, r.max];
    };
    const fs = (s) => fc.eval(s);
    const grads = (s) => gc.map((c) => c.eval(s));
    const okAt = (s) => E().finite(fs(s)) && grads(s).every((g) => E().finite(g));
    // P₀: точка задачи, иначе — круглые значения на 3/4 отрезков (как у анимации примера), где всё конечно и ∇f ≠ 0
    const given = {};
    (p.point || []).forEach((q) => (given[q.name] = q.value));
    const at = (t) => {
      const s = {};
      for (const v of args) {
        const r = range(v);
        s[v] = Number.isFinite(given[v]) ? given[v] : Math.round((r[0] + t * (r[1] - r[0])) * 2) / 2;
      }
      return s;
    };
    const cands = [0.75, 0.62, 0.38, 0.25, 0.88, 0.5].map(at);
    const s0 = cands.find((s) => okAt(s) && Math.hypot(...grads(s)) > 1e-6) || cands.find(okAt);
    if (!s0) return null;
    const [a, b] = args;
    const rest = args.slice(2);
    const P0 = args.map((v) => s0[v]);
    const f0 = fs(s0);
    const g0 = grads(s0);
    const X = range(a);
    const Y = range(b);
    const scope = (x, y) => Object.assign({}, s0, { [a]: x, [b]: y });
    const f2 = (x, y) => fs(scope(x, y));
    const vals = [];
    for (let j = 0; j <= 28; j++) for (let i = 0; i <= 28; i++) vals.push(f2(X[0] + ((X[1] - X[0]) * i) / 28, Y[0] + ((Y[1] - Y[0]) * j) / 28));
    const z = rangeOf(vals, 0.06);
    if (!z) return null;
    const levels = Array.from({ length: 11 }, (_, k) => z[0] + ((z[1] - z[0]) * (k + 1)) / 12);
    // срезы через P₀ по каждой переменной
    const A = MC.trainerAnim;
    const slices = args.map((v) => {
      const fixed = Object.assign({}, s0);
      delete fixed[v];
      const sw = { v, fixed, x: range(v), x0: s0[v] };
      const c = A.curve(fs, sw);
      return c ? { v, x: sw.x, pts: c.pts, y: c.y, sw } : null;
    });
    if (!slices.every(Boolean)) return null;
    // таблица значений: столбцы — a, строки — b сверху вниз по убыванию (как на карте)
    const as = niceGrid(X, s0[a]);
    const bs = niceGrid(Y, s0[b]).reverse();
    const cells = bs.map((y) => as.map((x) => f2(x, y)));
    // ход решения: группы строк по шагам анимации
    const views = p.parts.map((q, k) => T.partView(p, k));
    const ls = views.map((v) => T.lessonOf(v, lang));
    const chains = ls.map((l) => l.chain);
    const first = chains[0];
    const common = chains.every((c) => c && first && c.links.length === first.links.length && c.links.every((l, i) => l.etex === first.links[i].etex));
    const dd = (v) => '\\dfrac{\\partial ' + F + '}{\\partial ' + v + '}';
    const items = [];
    if (common) {
      const links = first.links;
      const last = links.length - 1;
      links.slice(0, last).forEach((l) => items.push({ tex: l.out + ' = ' + l.etex, dtex: l.dlabel + ' = ' + l.dtex }));
      const bot = links[last];
      items.push({ tex: bot.out + ' = ' + bot.etex, dtex: chains.map((c) => c.links[last].dlabel + ' = ' + c.links[last].dtex).join(',\\quad ') });
    }
    const partLines = p.parts.map((q, k) => {
      const c = chains[k];
      return dd(args[k]) + ' = ' + (c ? c.productTex + ' = ' : '') + q.answer.tex;
    });
    const tt = T.totalTex(p, lang, () => true);
    const sep = sepOf(lang);
    // подстановка P₀ в каждую частную производную по шагам: из чего получается каждое число
    const point = args.map((v) => ({ name: v, value: s0[v] }));
    const subs = p.parts.map((q) => T.substSteps(q.answer.expr, args, point, lang));
    const subLines = p.parts.map((q, k) => (subs[k] ? T.substTex(dd(args[k]) + '(P_0)', subs[k], lang) : dd(args[k]) + '(P_0) = ' + texNum(g0[k], lang, 4)));
    // итог: точный вид (e², ⅘ …), если все производные посчитаны, и приближённый — когда точный не число
    const fin = subs.map((st, k) => (st ? st.lines[st.lines.length - 1] : texNum(g0[k], lang, 4)));
    const allExact = subs.every((st) => st && st.exact);
    const nums = g0.map((g) => texNum(g, lang, 4));
    const vec = (xs) => '\\left(' + xs.join(sep) + '\\right)';
    const comb = (xs) => {
      let out = '';
      xs.forEach((c, k) => {
        const t = String(c).trim();
        const minus = /^-/.test(t);
        const neg = minus && k > 0;
        const body = minus ? t.slice(1).trim() : t;
        // в скобки — только если в коэффициенте есть + или − вне скобок и дробей
        let depth = 0;
        let top = false;
        for (const ch of body) {
          if (ch === '{' || ch === '(') depth++;
          else if (ch === '}' || ch === ')') depth--;
          else if ((ch === '+' || ch === '-') && depth === 0) top = true;
        }
        const wrap = top ? '\\left(' + body + '\\right)' : body;
        out += (k ? (neg ? ' - ' : ' + ') : minus ? '-' : '') + wrap + '\\,d' + args[k];
      });
      return out;
    };
    const symbolic = !allExact && subs.every(Boolean);
    // точный вид и приближённый — двумя строками, чтобы помещалось на телефоне
    const two = (lhs, a, b) => (symbolic ? '\\begin{aligned}' + lhs + ' &= ' + a + '\\\\[0.3em] &\\approx ' + b + '\\end{aligned}' : lhs + ' = ' + (allExact ? a : b));
    const gradNum = two('\\nabla ' + F + '(P_0)', vec(fin), vec(nums));
    const dfNum = two('d' + F, comb(fin), comb(nums));
    const groups = [[], partLines, [tt.grad, tt.df, 'P_0 = ' + ptTex(P0, lang), args.map((v) => v + ' = ' + texNum(s0[v], lang, 3)).join(sep), ...subLines, gradNum, dfNum]];
    // полный дифференциал против приращения: шаг d = h·s, s — направление в пределах отрезков
    // направление шага: по первой переменной — в сторону, где больше места, по второй — в обратную (шаг не идёт
    // вдоль одной оси), по третьей — где больше места; длина — доля отрезка, но не дальше его края
    let firstSgn = 1;
    const dir = args.map((v, k) => {
      const r = range(v);
      const room = { 1: r[1] - s0[v], '-1': s0[v] - r[0] };
      let sgn = room[1] >= room[-1] ? 1 : -1;
      if (k === 0) firstSgn = sgn;
      if (k === 1 && room[-firstSgn] > 0.15 * (r[1] - r[0])) sgn = -firstSgn;
      return sgn * Math.min((r[1] - r[0]) * [0.3, 0.22, 0.15][Math.min(k, 2)], 0.85 * room[sgn]);
    });
    const H0 = [0.6, 0.3, 0.15, 0.06, 0.02];
    const diffRows = H0.map((h) => {
      const d = dir.map((x) => x * h);
      const s1 = Object.assign({}, s0);
      args.forEach((v, k) => (s1[v] = s0[v] + d[k]));
      const dF = fs(s1) - f0;
      const df = g0.reduce((m, g, k) => m + g * d[k], 0);
      return { h, d, dF, df, err: dF - df, s1 };
    }).filter((r) => E().finite(r.dF));
    // проверка градиента: P₀ и точки сетки по диагонали карты
    const pts = [s0];
    const as2 = as.slice();
    const bs2 = bs.slice();
    for (let i = 0; i < Math.min(as2.length, bs2.length) && pts.length < 5; i++) {
      const s = scope(as2[i], bs2[i]);
      if (okAt(s) && !pts.some((q) => args.every((v) => Math.abs(q[v] - s[v]) < 1e-9))) pts.push(s);
    }
    const checkRows = pts.map((s) => {
      const g = grads(s);
      const q = args.map((v) => E().derivative(fs, s, v));
      return { s, coords: args.map((v) => s[v]), g, q, ok: g.every((x, k) => E().close(x, q[k], 1e-5)) };
    });
    const gmax = Math.max(1e-9, ...checkRows.map((r) => Math.hypot(r.g[0], r.g[1])));
    return {
      F, args, a, b, rest, P0, s0, f0, g0, X, Y, z, levels, f2, fs, grads, scope, slices,
      grid: { as, bs, cells }, steps: { common, items, groups }, dir,
      diff: { rows: diffRows }, check: { rows: checkRows }, gmax,
      fixedText: rest.map((v) => '$' + v + ' = ' + texNum(s0[v], lang, 2) + '$').join(', '),
    };
  }

  /* ------------------------------------ граф ------------------------------------ */
  const pretty = (s) => (MC.trainerAnimViews ? MC.trainerAnimViews.pretty(s) : String(s));
  /**
   * Граф вычислений со входами для всех переменных: {nodes, edges, run(scope) → {val, local, adj, ok}, cols, d, fname,
   * mode: 'chain' | 'ast'}. Звенья общие для всех частных производных — граф из них (нижнее звено со входами всех
   * переменных); иначе — граф по записи функции (действия — узлы, линейные действия входят в узел ниже). null — больше 9 узлов.
   */
  function totalGraph(p, lang = 'ru') {
    if (!p || p.kind !== 'total') return null;
    const T = TR();
    const args = p.fn.args;
    const F = p.fn.name;
    let G = null;
    for (const make of [() => chainGraph(p, lang, T), () => astGraph(p, T)]) {
      try {
        G = make();
      } catch (e) {
        G = null;
      }
      if (G) break;
    }
    if (!G) return null;
    const col = {};
    args.forEach((v) => (col[v] = 0));
    for (const n of G.nodes) if (!n.input) col[n.id] = 1 + Math.max(0, ...G.edges.filter((e) => e.to === n.id).map((e) => col[e.from]));
    G.nodes.forEach((n) => (n.col = col[n.id]));
    G.cols = 1 + Math.max(...G.nodes.map((n) => n.col));
    G.d = '∂';
    G.fname = F;
    G.wrt = args[0];
    const run = G.run;
    G.run = (s) => {
      const r = run(s);
      r.ok = Object.values(r.val).every((q) => E().finite(q)) && Object.values(r.adj).every((q) => E().finite(q)) && r.local.every((q) => E().finite(q));
      return r;
    };
    return G;
  }

  /** Граф из общих звеньев: входы → нижнее звено → … → функция. */
  function chainGraph(p, lang, T) {
    const args = p.fn.args;
    const F = p.fn.name;
    const views = p.parts.map((q, k) => T.partView(p, k));
    if (!views.every((v) => T.lessonOf(v, lang).chain)) return null;
    const plans = views.map((v) => T.chainPlan(v));
    if (!plans.every((pl) => pl && pl.length === plans[0].length && pl.length >= 1)) return null;
    const answers = views.map((v, k) => T.chainAnswer(v, plans[k].length, lang));
    const k0 = answers[0].k;
    if (!answers.every((an) => an.k === k0 && an.chain.every((l, i) => l.e === answers[0].chain[i].e))) return null;
    const rows = T.chainRows(views[0], k0);
    const chain = answers[0].chain;
    const ce = [];
    const cd = [];
    for (let i = 0; i < k0; i++) {
      const vars = i === k0 - 1 ? args : [rows[i].in];
      const c = E().compile(chain[i].e, vars);
      if (!c.ok) return null; // верхнее звено зависит не только от своей буквы
      ce.push(c);
      if (i < k0 - 1) {
        const d = E().compile(chain[i].d, vars);
        if (!d.ok) return null;
        cd.push(d);
      }
    }
    // частные производные нижнего звена — из цепочки каждой части
    const bot = answers.map((an) => E().compile(an.chain[k0 - 1].d, args));
    if (!bot.every((c) => c.ok)) return null;
    const deps = [...E().varsOf(ce[k0 - 1].ast)].filter((v) => args.includes(v));
    const u = rows[k0 - 1].out;
    const nodes = args.map((v) => ({ id: v, name: v, show: v, input: true }));
    const edges = [];
    nodes.push({ id: u, name: u, show: pretty(chain[k0 - 1].e) });
    args.forEach((v, k) => deps.includes(v) && edges.push({ from: v, to: u, label: '∂' + u + '/∂' + v, ltext: pretty(answers[k].chain[k0 - 1].d), part: k }));
    for (let i = k0 - 2; i >= 0; i--) {
      nodes.push({ id: rows[i].out, name: rows[i].out, show: pretty(chain[i].e) });
      edges.push({ from: rows[i].in, to: rows[i].out, label: 'd' + rows[i].out + '/d' + rows[i].in, ltext: pretty(chain[i].d), link: i });
    }
    const run = (s) => {
      const val = {};
      args.forEach((v) => (val[v] = s[v]));
      val[u] = ce[k0 - 1].eval(s);
      const local = [];
      for (const e of edges) {
        if (e.part !== undefined) local.push(bot[e.part].eval(s));
        else {
          const i = e.link;
          const sc = { [rows[i].in]: val[rows[i].in] };
          val[rows[i].out] = ce[i].eval(sc);
          local.push(cd[i].eval(sc));
        }
      }
      const adj = { [F]: 1 };
      for (let j = edges.length - 1; j >= 0; j--) {
        const e = edges[j];
        adj[e.from] = (adj[e.from] || 0) + adj[e.to] * local[j];
      }
      args.forEach((v) => adj[v] === undefined && (adj[v] = 0));
      return { val, local, adj };
    };
    return { mode: 'chain', nodes, edges, run };
  }

  /** Граф по записи функции: действие — узел; линейное действие с одним входом (знак, множитель, слагаемое) входит в узел ниже. */
  function astGraph(p, T) {
    const args = p.fn.args;
    const F = p.fn.name;
    const c = E().compile(p.fn.expr, args);
    if (!c.ok) return null;
    const pool = T.chainNames(p, 14);
    const strip = (n) => (n.t === 'paren' ? strip(n.a) : n);
    const isConst = (n) => E().varsOf(n).size === 0;
    const byName = {};
    const order = [];
    const subst = (n, name, rep) => {
      if (!n) return n;
      if (n.t === 'var' && n.n === name) return { t: 'paren', a: rep };
      const o = Object.assign({}, n);
      if (n.a) o.a = subst(n.a, name, rep);
      if (n.b) o.b = subst(n.b, name, rep);
      return o;
    };
    const linear = (n, kid) => n.t === 'neg' || ((n.t === 'add' || n.t === 'sub' || n.t === 'mul') && (isConst(n.a) || isConst(n.b))) || (n.t === 'div' && isConst(n.b) && kid === 'a');
    function walk(n0) {
      const n = strip(n0);
      if (n.t === 'var') return { ref: n.n };
      if (isConst(n)) return null;
      const keys = n.t === 'fn' || n.t === 'neg' ? ['a'] : ['a', 'b'];
      const kids = {};
      keys.forEach((k) => (kids[k] = walk(n[k])));
      const loc = Object.assign({}, n);
      const deps = [];
      keys.forEach((k) => {
        const r = kids[k];
        if (r) {
          loc[k] = { t: 'var', n: r.ref };
          if (!deps.includes(r.ref)) deps.push(r.ref);
        }
      });
      const one = keys.filter((k) => kids[k]);
      if (one.length === 1 && byName[kids[one[0]].ref] && linear(n, one[0])) {
        const node = byName[kids[one[0]].ref];
        node.ast = subst(loc, node.name, node.ast);
        return { ref: node.name };
      }
      const name = pool.shift();
      if (!name) throw new Error('too many nodes');
      const node = { name, ast: loc, deps };
      byName[name] = node;
      order.push(node);
      return { ref: name };
    }
    const top = walk(c.ast);
    if (!top || !byName[top.ref] || order.length > 6) return null;
    // верхний узел — функция
    const last = byName[top.ref];
    const rename = (n, from, to) => {
      if (!n) return n;
      if (n.t === 'var' && n.n === from) return { t: 'var', n: to };
      const o = Object.assign({}, n);
      if (n.a) o.a = rename(n.a, from, to);
      if (n.b) o.b = rename(n.b, from, to);
      return o;
    };
    order.forEach((nd) => {
      nd.ast = rename(nd.ast, last.name, F);
      nd.deps = nd.deps.map((d) => (d === last.name ? F : d));
    });
    last.name = F;
    const nodes = args.map((v) => ({ id: v, name: v, show: v, input: true }));
    const edges = [];
    const comp = [];
    for (const nd of order) {
      const text = E().toText(nd.ast);
      const cc = E().compile(text, nd.deps);
      if (!cc.ok) return null;
      const ds = nd.deps.map((dep) => {
        const da = E().diff(cc.ast, dep);
        const dt = da ? E().toText(E().simplify(da)) : null;
        const dc = dt ? E().compile(dt, nd.deps) : null;
        return dc && dc.ok ? { dc, dt } : null;
      });
      if (!ds.every(Boolean)) return null;
      nodes.push({ id: nd.name, name: nd.name, show: pretty(text) });
      nd.deps.forEach((dep, i) => edges.push({ from: dep, to: nd.name, label: '∂' + nd.name + '/∂' + dep, ltext: pretty(ds[i].dt), node: comp.length, i }));
      comp.push({ nd, cc, ds });
    }
    if (nodes.length > 9) return null;
    const run = (s) => {
      const val = {};
      args.forEach((v) => (val[v] = s[v]));
      const locOf = {};
      comp.forEach(({ nd, cc, ds }, ci) => {
        const sc = {};
        nd.deps.forEach((d) => (sc[d] = val[d]));
        val[nd.name] = cc.eval(sc);
        locOf[ci] = ds.map((q) => q.dc.eval(sc));
      });
      const local = edges.map((e) => locOf[e.node][e.i]);
      const adj = { [F]: 1 };
      for (let j = edges.length - 1; j >= 0; j--) {
        const e = edges[j];
        adj[e.from] = (adj[e.from] || 0) + (adj[e.to] || 0) * local[j];
      }
      args.forEach((v) => adj[v] === undefined && (adj[v] = 0));
      return { val, local, adj };
    };
    return { mode: 'ast', nodes, edges, run };
  }

  /* ------------------------------------ рисунок ------------------------------------ */
  const memo = new Map();
  const DUR = { example: 11000, solution: 24000 };
  const STAGES = {
    example: [{ key: 'slices', from: 0, to: 0.45 }, { key: 'level', from: 0.45, to: 0.62 }, { key: 'table', from: 0.62, to: 1 }],
    solution: [{ key: 'links', from: 0, to: 0.18 }, { key: 'partials', from: 0.18, to: 0.38 }, { key: 'plane', from: 0.38, to: 0.56 }, { key: 'diff', from: 0.56, to: 0.78 }, { key: 'check', from: 0.78, to: 1 }],
  };
  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const CLS = ['accent', 'warm', 'teal'];
  const SW = ['accent', 'warm solid', 'teal'];

  /**
   * Блок «Анимация» единого вида. o = {lang, done, open, tab, view, onTab, onView, onToggle}. done — все части найдены
   * или разобраны (иначе вкладка «Решение» закрыта).
   */
  function mount(p, o = {}) {
    const lang = o.lang || 'ru';
    const L = S(lang);
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const D = totalAnimData(p, lang);
    if (!D) return null;
    let graph;
    const graphOf = () => (graph === undefined ? (graph = totalGraph(p, lang)) : graph);
    let tab = o.tab === 'solution' && o.done ? 'solution' : 'example';
    let view = o.view === '3d' && MC.Plot3D ? '3d' : o.view === 'graph' && graphOf() ? 'graph' : '2d';
    const el = H('section', { class: 'tr-anim tr-anim-total', 'aria-label': L.title });
    const tabs = H('div', { class: 'tr-tabs', role: 'tablist', 'aria-label': L.title });
    const tb = {};
    for (const k of ['example', 'solution']) {
      const locked = k === 'solution' && !o.done;
      const b = H('button', { type: 'button', role: 'tab', class: 'tr-tab', 'aria-selected': String(k === tab), disabled: locked ? true : null, title: locked ? L.locked : null }, L.tabs[k]);
      b.addEventListener('click', () => {
        if (tab === k) return;
        tab = k;
        Object.entries(tb).forEach(([kk, bb]) => bb.setAttribute('aria-selected', String(kk === tab)));
        if (o.onTab) o.onTab(tab);
        build(true);
      });
      tb[k] = b;
      tabs.appendChild(b);
    }
    const vb = {};
    const views = H('div', { class: 'tr-tabs tr-anim-views', role: 'group', 'aria-label': L.viewAria });
    for (const k of ['2d', '3d', 'graph']) {
      const off = (k === '3d' && !MC.Plot3D) || (k === 'graph' && !graphOf());
      const b = H('button', { type: 'button', class: 'tr-tab', 'data-view': k, 'aria-pressed': String(k === view), disabled: off ? true : null, title: off && k === 'graph' ? L.noGraph : null }, L.views[k]);
      b.addEventListener('click', () => {
        if (view === k) return;
        view = k;
        Object.entries(vb).forEach(([kk, bb]) => bb.setAttribute('aria-pressed', String(kk === view)));
        if (o.onView) o.onView(view);
        build(false);
      });
      vb[k] = b;
      views.appendChild(b);
    }
    const stage = H('div', { class: 'tr-anim-stage' });
    const lock = o.done ? null : H('p', { class: 'tr-anim-lock' }, L.locked);
    const toggle = H('button', { type: 'button', class: 'icon-btn tr-anim-toggle', title: L.toggle, 'aria-label': L.toggle, 'aria-expanded': String(o.open !== false) }, MC.ui.icon('arrow'));
    // общий проигрыватель (assets/js/timeline.js): шаги назад/вперёд, скорость, пояснение шага, полный экран
    const fs = MC.anim.fullscreen(el, { onchange: () => started && open && build(false) });
    let t = 0;
    let draw = null;
    const stagesOf = (k) => STAGES[k].map((s) => ({ key: s.key, label: L.stages[s.key], dur: ((s.to - s.from) * DUR[k]) / 1000 }));
    const tl = MC.anim.timeline({
      stages: stagesOf(tab), keyHost: el, autoplay: false, t0: 0,
      cls: { play: 'tr-anim-play', scrub: 'tr-anim-scrub', chip: 'tr-anim-chip', chips: 'tr-anim-chips', detail: 'tr-anim-cap' },
      text: { play: L.play, pause: L.pause, restart: L.restart, progress: L.scrub },
      isLive: () => el.isConnected,
      onplay: (on) => el.classList.toggle('playing', on),
      detail: (k) => (draw ? captionOf(k) : ''),
      paint: (s) => {
        if (!draw) return;
        t = s.p;
        memo.set(key(), t);
        draw(t);
      },
    });
    const setPlaying = (on) => (on ? tl.play() : tl.pause());
    const body = H('div', { class: 'tr-anim-body' }, stage, tl.el);
    el.append(H('div', { class: 'tr-anim-head' }, H('strong', { class: 'tr-work-title' }, L.title), H('span', { class: 'tr-anim-kicker' }, L.kicker), tabs, views, fs.button, toggle), ...[lock, body].filter(Boolean));
    let open = o.open !== false;
    el.classList.toggle('closed', !open);
    toggle.addEventListener('click', () => {
      open = !open;
      el.classList.toggle('closed', !open);
      toggle.setAttribute('aria-expanded', String(open));
      if (o.onToggle) o.onToggle(open);
      if (!open) setPlaying(false);
      else if (!started) start();
      else build(false);
    });

    const key = () => (p.id || p.key || '') + ':whole:' + tab;
    const rich = (text) => (MC.fig && MC.fig.rich ? MC.fig.rich(text) : document.createTextNode(text.replace(/\$/g, '')));
    const tex = (s, display) => {
      const n = H(display ? 'div' : 'span', { class: display ? 'tr-display' : null });
      MC.math.set(n, s, display);
      return n;
    };
    function captionOf(k) {
      const C = L.cap[view === 'graph' ? 'graph' : 'flat'];
      let c = C[k === 'links' && !D.steps.common ? 'linksSep' : k];
      if (typeof c === 'function') c = k === 'table' ? c(D.a, D.b) : c(D.F);
      const pt = k === 'slices' || k === 'links' ? ' ' + L.point(ptTex(D.P0, lang)) : '';
      return c + pt + (D.fixedText && view !== 'graph' ? ' ' + L.fixed(D.fixedText) : '');
    }

    /** Доля шага k (0…1) в момент u; до шага — 0, после — 1. */
    const part = (u, k) => {
      const s = STAGES[tab].find((q) => q.key === k);
      return clamp((u - s.from) / (s.to - s.from), 0, 1);
    };

    function build(autoplay) {
      setPlaying(false);
      stage.replaceChildren();
      draw = null;
      tl.setStages(stagesOf(tab));
      draw = makeView();
      const saved = memo.get(key());
      tl.seekP(reduce ? 1 : saved !== undefined ? saved : 0);
      tl.refresh();
      if (autoplay && !reduce && t < 1) setPlaying(true);
    }

    const width = () => Math.max(260, Math.min(el.classList.contains('is-fs') ? 1100 : 720, stage.clientWidth || 600));
    function legend(items) {
      return H('div', { class: 'tr-cmp-keys tr-anim-keys' }, items.map(([cls, text]) => H('span', { class: 'tr-cmp-key' }, H('i', { class: 'tr-sw ' + cls, 'aria-hidden': 'true' }), rich(text))));
    }
    function revealRows(trs, u) {
      const n = trs.length;
      const shown = u >= 1 ? n : Math.floor(u * (n + 0.999));
      trs.forEach((tr, i) => {
        tr.classList.toggle('pending', i >= shown);
        tr.classList.toggle('cur', u > 0 && u < 1 && i === shown - 1);
      });
      return shown - 1;
    }
    function table(cls, aria, head, rows) {
      const trs = rows.map((r) => H('tr', null, r));
      const tbl = H('table', { class: 'data tr-anim-table ' + cls, 'aria-label': aria }, H('thead', null, H('tr', null, head)), H('tbody', null, trs));
      return { wrap: H('div', { class: 'table-wrap tr-anim-tw' }, tbl), trs };
    }
    const dd = (v) => '\\tfrac{\\partial ' + D.F + '}{\\partial ' + v + '}';
    const numCell = (x, d = 4, cls = null) => H('td', { class: cls }, E().finite(x) ? fmt(x, lang, d) : '—');

    /* ---------- таблицы ---------- */
    function gridTable() {
      const g = D.grid;
      const head = [H('th', { class: 'tr-ta-corner' }, tex(D.b + '\\,\\backslash\\,' + D.a))].concat(g.as.map((x) => H('th', null, fmt(x, lang, 3))));
      const rows = g.bs.map((y, j) => [H('th', { scope: 'row' }, fmt(y, lang, 3))].concat(g.cells[j].map((v) => numCell(v))));
      const tb = table('tr-ta-grid', L.tableAria, head, rows);
      // клетка точки P₀
      tb.trs.forEach((tr, j) => [...tr.children].slice(1).forEach((td, i) => {
        if (Math.abs(g.as[i] - D.s0[D.a]) < 1e-9 && Math.abs(g.bs[j] - D.s0[D.b]) < 1e-9) td.classList.add('p0');
      }));
      return tb;
    }
    function diffTable() {
      const n = Math.min(D.args.length, 3);
      const head = D.args.slice(0, n).map((v) => H('th', null, tex('d' + v))).concat([H('th', null, tex('\\Delta ' + D.F)), H('th', null, tex('d' + D.F)), H('th', null, tex('\\Delta ' + D.F + ' - d' + D.F))]);
      const rows = D.diff.rows.map((r) => r.d.slice(0, n).map((x) => numCell(x, 4)).concat([numCell(r.dF, 5, 'em'), numCell(r.df, 5, 'em'), H('td', null, small(r.err, lang, 5))]));
      return table('tr-ta-diff', L.diffAria, head, rows);
    }
    function checkTable() {
      const head = D.args.map((v) => H('th', null, tex(v)));
      D.args.forEach((v) => head.push(H('th', null, tex(dd(v))), H('th', { title: L.cols.quotientTitle }, L.cols.quotient)));
      head.push(H('th', { 'aria-label': '✓' }, ''));
      const rows = D.check.rows.map((r) => {
        const cells = r.coords.map((x) => numCell(x, 3));
        r.g.forEach((g, k) => cells.push(numCell(g, 4, 'em'), numCell(r.q[k], 4)));
        cells.push(H('td', { class: 'tr-anim-ok' + (r.ok ? '' : ' bad') }, r.ok ? '✓' : '✗'));
        return cells;
      });
      return table('tr-ta-check', L.checkAria, head, rows);
    }

    /* ---------- ход решения ---------- */
    function stepsBox() {
      const items = D.steps.items.map((it) => H('li', { class: 'tr-anim-step' }, tex(it.tex), it.dtex ? tex(it.dtex) : null));
      const groups = D.steps.groups.map((g) => g.map((s) => H('div', { class: 'tr-anim-line' }, tex(s, true))));
      groups[0] = items;
      const box = H('div', { class: 'tr-anim-steps' }, items.length ? H('ol', null, items) : null, groups[1], groups[2]);
      stage.appendChild(box);
      return (u) => {
        const fr = [part(u, 'links'), part(u, 'partials'), part(u, 'plane')];
        groups.forEach((g, gi) => {
          const shown = fr[gi] >= 1 ? g.length : Math.floor(fr[gi] * (g.length + 0.999));
          g.forEach((n, i) => {
            n.classList.toggle('pending', i >= shown);
            n.classList.toggle('cur', fr[gi] > 0 && fr[gi] < 1 && i === shown - 1);
          });
        });
      };
    }

    /* ---------- состояние кадра ---------- */
    /**
     * Что видно в момент u: {trace — доля пути точек по срезам, level, tangents, plane, grad, step — строка шага dF/ΔF,
     * dots — клетки или точки проверки, cur — текущая точка (scope), gradAt — показать ∇ в cur, bwd/fwd — проходы графа}.
     */
    function frameState(u) {
      const s = { trace: 1, level: 0, tangents: 0, plane: 0, grad: 0, step: null, dots: [], cur: null, gradAt: false, fwd: 1, bwd: 0, row: -1, cell: null };
      if (tab === 'example') {
        s.trace = ease(part(u, 'slices'));
        s.fwd = s.trace;
        s.level = part(u, 'level');
        return s;
      }
      s.trace = 1;
      s.level = 1;
      s.fwd = ease(part(u, 'links'));
      s.tangents = ease(part(u, 'partials'));
      s.bwd = s.tangents;
      s.plane = ease(part(u, 'plane'));
      s.grad = clamp(part(u, 'plane') * 1.6 - 0.6, 0, 1);
      return s;
    }

    function makeView() {
      const w = width();
      const solution = tab === 'solution';
      const steps = solution ? stepsBox() : null;
      const pic = view === 'graph' ? graphView(w) : view === '3d' && MC.Plot3D ? spaceView(w) : flatView(w);
      const read = H('div', { class: 'tr-anim-read' });
      stage.appendChild(read);
      const grid = solution ? null : gridTable();
      const dt = solution ? diffTable() : null;
      const ct = solution ? checkTable() : null;
      [grid, dt, ct].forEach((x) => x && stage.appendChild(x.wrap));
      return (u) => {
        if (steps) steps(u);
        const s = frameState(u);
        if (grid) {
          const ri = revealRows(grid.trs, part(u, 'table'));
          // клетка за клеткой внутри строки: текущая — последняя показанная строка, проходим её слева направо
          grid.trs.forEach((tr) => [...tr.children].forEach((td) => td.classList.remove('cell')));
          s.dots = [];
          for (let j = 0; j <= ri; j++) D.grid.as.forEach((x) => s.dots.push([x, D.grid.bs[j]]));
          if (ri >= 0 && part(u, 'table') < 1) {
            const j = ri;
            const frac = part(u, 'table') * (grid.trs.length + 0.999) - j;
            const i = clamp(Math.floor(frac * D.grid.as.length), 0, D.grid.as.length - 1);
            s.cell = [D.grid.as[i], D.grid.bs[j]];
            s.cur = D.scope(s.cell[0], s.cell[1]);
            const td = grid.trs[j].children[i + 1];
            if (td) td.classList.add('cell');
          }
        }
        if (dt) dt.wrap.hidden = part(u, 'diff') <= 0;
        if (ct) ct.wrap.hidden = part(u, 'check') <= 0;
        if (dt) {
          const ri = revealRows(dt.trs, part(u, 'diff'));
          if (part(u, 'diff') > 0) s.step = D.diff.rows[Math.max(0, ri)];
          if (part(u, 'diff') >= 1 && part(u, 'check') <= 0) s.step = D.diff.rows[D.diff.rows.length - 1];
        }
        if (ct) {
          const pu = part(u, 'check');
          const ri = revealRows(ct.trs, pu);
          if (pu > 0) {
            s.step = null;
            s.dots = D.check.rows.slice(0, ri + 1).map((r) => [r.s[D.a], r.s[D.b]]);
            const r = D.check.rows[Math.max(0, ri)];
            s.cur = pu < 1 ? r.s : D.s0;
            s.gradAt = true;
            s.row = ri;
          }
        }
        pic.draw(s);
        read.replaceChildren(rich(readText(s)));
      };
    }

    /* ---------- подпись под рисунком ---------- */
    function readText(s) {
      const F = D.F;
      const sep = lang === 'en' ? ',\\; ' : ';\\; ';
      const pt = (sc) => ptTex(D.args.map((v) => sc[v]), lang);
      if (s.cell) return '$(' + D.a + sep + D.b + ') = ' + ptTex(s.cell, lang) + ':\\; ' + F + ' = ' + texNum(D.f2(s.cell[0], s.cell[1]), lang, 4) + '$';
      if (s.gradAt && s.cur) {
        const g = D.grads(s.cur);
        return '$' + pt(s.cur) + ':\\; \\nabla ' + F + ' = \\left(' + g.map((x) => texNum(x, lang, 4)).join(sepOf(lang)) + '\\right)$';
      }
      if (s.step) {
        const r = s.step;
        return '$' + r.d.map((x, k) => 'd' + D.args[k] + ' = ' + texNum(x, lang, 4)).join(',\\; ') + ':\\quad \\Delta ' + F + ' = ' + texNum(r.dF, lang, 5) + ',\\; d' + F + ' = ' + texNum(r.df, lang, 5) + ',\\; \\Delta ' + F + ' - d' + F + ' = ' + smallTex(r.err, lang, 5) + '$';
      }
      if (s.grad > 0) return '$\\nabla ' + F + '(P_0) = \\left(' + D.g0.map((x) => texNum(x, lang, 4)).join(sepOf(lang)) + '\\right),\\; |\\nabla ' + F + '| = ' + texNum(Math.hypot(...D.g0), lang, 4) + '$';
      if (s.tangents > 0) return '$' + D.args.map((v, k) => '\\tfrac{\\partial ' + F + '}{\\partial ' + v + '}(P_0) = ' + texNum(D.g0[k], lang, 4)).join(',\\; ') + '$';
      return '$P_0 = ' + pt(D.s0) + ':\\; ' + F + '(P_0) = ' + texNum(D.f0, lang, 4) + '$';
    }

    /* ---------- 2D: карта и срезы ---------- */
    function heat(plot) {
      const g = MC.svg('g', { class: 'heat' });
      const n = 40;
      const [x0, x1] = plot.xd;
      const [y0, y1] = plot.yd;
      const dx = (x1 - x0) / n;
      const dy = (y1 - y0) / n;
      const span = D.z[1] - D.z[0];
      const r2 = (v) => Math.round(v * 100) / 100;
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const v = D.f2(x0 + (i + 0.5) * dx, y0 + (j + 0.5) * dy);
          if (!E().finite(v)) continue;
          const tt = clamp((v - D.z[0]) / span, 0, 1);
          const X = plot.sx(x0 + i * dx);
          const Y = plot.sy(y0 + (j + 1) * dy);
          const rc = MC.svg('rect', { x: r2(X), y: r2(Y), width: r2(plot.sx(x0 + (i + 1) * dx) - X + 0.6), height: r2(plot.sy(y0 + j * dy) - Y + 0.6) });
          rc.style.fill = 'color-mix(in oklab, var(--accent) ' + Math.round(8 + 58 * tt) + '%, var(--bg3))';
          g.appendChild(rc);
        }
      }
      plot.back.insertBefore(g, plot.back.firstChild);
    }
    function flatView(w) {
      const wide = w >= 600;
      const grid = H('div', { class: 'tr-ta-2d' + (wide ? ' wide' : '') });
      stage.appendChild(grid);
      const mapBox = H('div', { class: 'tr-anim-plot', role: 'img', 'aria-label': L.mapAria(D.F) });
      const side = H('div', { class: 'tr-ta-slices' });
      grid.append(mapBox, side);
      const mw = wide ? Math.round(w * 0.5) : w;
      const spanR = (D.Y[1] - D.Y[0]) / (D.X[1] - D.X[0]);
      const mh = Math.round(clamp((mw - 52) * clamp(spanR, 0.6, 1.4) + 44, 220, wide ? 420 : 380));
      const map = new MC.Plot(mapBox, { width: mw, height: mh, x: D.X, y: D.Y, equal: true, margin: { l: 40, b: 30 }, label: L.mapAria(D.F) });
      map.axes({ grid: false, xLabel: D.a, yLabel: D.b });
      heat(map);
      map.contours(D.f2, D.levels, { nx: 90, layer: 'back', major: (c, i) => i % 3 === 1 });
      const lvl = map.contours(D.f2, [D.f0], { nx: 140, layer: 'back' });
      lvl.setAttribute('class', 'lvl-ink');
      // срезы: у каждой переменной свой график
      const sw2 = wide ? w - mw - 16 : w;
      const n = D.slices.length;
      const sh = wide ? Math.max(112, Math.round((mh - 10 * (n - 1)) / n)) : 150;
      const plots = D.slices.map((sl, k) => {
        const host = H('div', { class: 'tr-anim-plot', role: 'img', 'aria-label': L.sliceAria(sl.v) });
        side.appendChild(host);
        const pl = new MC.Plot(host, { width: sw2, height: sh, x: sl.x, y: sl.y, margin: { l: 44, t: 10, b: 26 }, label: L.sliceAria(sl.v) });
        const others = D.args.filter((v) => v !== sl.v);
        pl.axes({ xLabel: sl.v, yLabel: D.F + '(' + D.args.map((v) => (v === sl.v ? v : v + '₀')).join(', ') + ')', yCount: 3 });
        void others;
        return pl;
      });
      const keys = D.slices.map((sl, k) => [SW[k], L.sliceOf(sl.v)]).concat([['thin', L.level], ['grad', '$\\nabla ' + D.F + '$']]);
      stage.appendChild(legend(keys));
      const k2 = (0.3 * Math.min(D.X[1] - D.X[0], D.Y[1] - D.Y[0])) / D.gmax;
      const a0 = D.s0[D.a];
      const b0 = D.s0[D.b];
      return {
        draw(s) {
          map.clear();
          lvl.style.display = s.level > 0 ? '' : 'none';
          lvl.style.opacity = String(s.level);
          // срезы на карте: прямые через P₀, идут вместе с точками
          const xa = D.X[0] + (D.X[1] - D.X[0]) * s.trace;
          const yb = D.Y[0] + (D.Y[1] - D.Y[0]) * s.trace;
          map.path([[D.X[0], b0], [xa, b0]], 'curve thin dash accent');
          map.path([[a0, D.Y[0]], [a0, yb]], 'curve thin dash warm');
          if (s.trace < 1) {
            map.dot(xa, b0, 'accent', 4);
            map.dot(a0, yb, 'warm', 4);
          }
          s.dots.forEach((q) => map.dot(q[0], q[1], 'faint', 3));
          // составляющие и градиент в P₀
          if (s.tangents > 0 && !s.gradAt) {
            const ga = D.g0[0] * k2 * s.tangents;
            const gb = D.g0[1] * k2 * s.tangents;
            if (Math.abs(ga) > 1e-9) map.arrow(a0, b0, a0 + ga, b0, 'accent', 'main', 8);
            if (Math.abs(gb) > 1e-9) map.arrow(a0, b0, a0, b0 + gb, 'warm', 'main', 8);
            if (s.grad > 0) {
              map.seg(a0 + ga, b0, a0 + ga, b0 + gb * s.grad, 'guide', 'main');
              map.seg(a0, b0 + gb, a0 + ga * s.grad, b0 + gb, 'guide', 'main');
              map.arrow(a0, b0, a0 + ga * s.grad, b0 + gb * s.grad, 'ink', 'main', 9);
            }
          }
          if (s.step) {
            const r = s.step;
            map.arrow(a0, b0, a0 + r.d[0], b0 + r.d[1], 'ink', 'main', 7);
            map.dot(a0 + r.d[0], b0 + r.d[1], 'warm', 4.5);
          }
          if (s.gradAt && s.cur) {
            const g = D.grads(s.cur);
            const q = [s.cur[D.a], s.cur[D.b]];
            map.arrow(q[0], q[1], q[0] + g[0] * k2, q[1] + g[1] * k2, 'ink', 'main', 8);
            map.dot(q[0], q[1], 'accent', 4.5);
          }
          if (s.cell) map.dot(s.cell[0], s.cell[1], 'accent', 5);
          map.dot(a0, b0, '', 5);
          // графики срезов
          plots.forEach((pl, k) => {
            const sl = D.slices[k];
            pl.clear();
            const to = sl.x[0] + (sl.x[1] - sl.x[0]) * s.trace;
            pl.path(sl.pts.filter((q) => !q || q[0] <= to + 1e-9), 'curve ' + CLS[k]);
            const v0 = D.s0[sl.v];
            if (s.trace < 1) {
              const y = D.fs(Object.assign({}, D.s0, { [sl.v]: to }));
              if (E().finite(y)) pl.dot(to, y, CLS[k], 4);
            }
            if (s.tangents > 0) {
              const kk = D.g0[k];
              const hx = (sl.x[1] - sl.x[0]) * 0.28 * s.tangents;
              pl.path([[v0 - hx, D.f0 - kk * hx], [v0 + hx, D.f0 + kk * hx]], 'curve ink');
            }
            if (s.trace >= 1 || v0 <= to) pl.dot(v0, D.f0, '', 4.5);
          });
        },
      };
    }

    /* ---------- 3D: поверхность ---------- */
    function spaceView(w) {
      const P3 = MC.Plot3D;
      const host = H('div', { class: 'tr-anim-plot alt p3', role: 'img', 'aria-label': L.space });
      stage.appendChild(host);
      const h = Math.round(Math.min(440, Math.max(300, w * 0.68)));
      const v = new P3(host, { width: w, height: h, x: D.X, y: D.Y, z: D.z, labels: { x: D.a, y: D.b, z: D.F }, label: L.space, zScale: 0.6, onview: () => tl.paint() });
      host.appendChild(H('p', { class: 'p3-hint' }, L.rotate));
      v.setSurface(D.f2, { n: w < 480 ? 20 : 26 });
      const iso = P3.isolines(D.f2, D.X, D.Y, D.levels, 44);
      const lvl = P3.isolines(D.f2, D.X, D.Y, [D.f0], 80)[0];
      const keys = [['accent', L.sliceOf(D.a)], ['warm solid', L.sliceOf(D.b)], ['thin', L.level], ['teal', L.plane], ['grad', '$\\nabla ' + D.F + '$']];
      stage.appendChild(legend(keys));
      const inZ = (z) => E().finite(z) && z >= D.z[0] && z <= D.z[1];
      const a0 = D.s0[D.a];
      const b0 = D.s0[D.b];
      const sx = D.X[1] - D.X[0];
      const sy = D.Y[1] - D.Y[0];
      const k2 = (0.3 * Math.min(sx, sy)) / D.gmax;
      const curveOn = (fn, lo, hi, n = 90) => {
        const out = [];
        for (let i = 0; i <= n; i++) {
          const q = fn(lo + ((hi - lo) * i) / n);
          out.push(inZ(q[2]) ? q : null);
        }
        return out;
      };
      return {
        draw(s) {
          v.begin();
          if (s.level > 0) iso.forEach((lv) => v.floorPath(lv.segs, 'p3-contour'));
          if (s.level > 0 && lvl) v.floorPath(lvl.segs, 'curve thin');
          const xa = D.X[0] + sx * s.trace;
          const yb = D.Y[0] + sy * s.trace;
          v.line3(curveOn((x) => [x, b0, D.f2(x, b0)], D.X[0], xa), 'curve thick accent', { bias: 0.05 });
          v.line3(curveOn((y) => [a0, y, D.f2(a0, y)], D.Y[0], yb), 'curve thick warm', { bias: 0.05 });
          v.floorPath([[[D.X[0], b0], [xa, b0]]], 'curve thin dash accent');
          v.floorPath([[[a0, D.Y[0]], [a0, yb]]], 'curve thin dash warm');
          if (s.trace < 1) {
            const za = D.f2(xa, b0);
            const zb = D.f2(a0, yb);
            if (inZ(za)) v.dot3(xa, b0, za, 'accent', 4.5, { bias: 0.1 });
            if (inZ(zb)) v.dot3(a0, yb, zb, 'warm', 4.5, { bias: 0.1 });
          }
          s.dots.forEach((q) => {
            const z = D.f2(q[0], q[1]);
            if (inZ(z)) v.dot3(q[0], q[1], z, 'faint', 3.5);
          });
          const z0 = D.f0;
          const [fa, fb] = D.g0;
          if (s.tangents > 0) {
            const hx = sx * 0.28 * s.tangents;
            const hy = sy * 0.28 * s.tangents;
            v.line3([[a0 - hx, b0, z0 - fa * hx], [a0 + hx, b0, z0 + fa * hx]].map((q) => [q[0], q[1], clamp(q[2], D.z[0], D.z[1])]), 'curve accent', { bias: 0.09 });
            v.line3([[a0, b0 - hy, z0 - fb * hy], [a0, b0 + hy, z0 + fb * hy]].map((q) => [q[0], q[1], clamp(q[2], D.z[0], D.z[1])]), 'curve warm', { bias: 0.09 });
          }
          if (s.plane > 0) {
            const zs = D.z[1] - D.z[0];
            const room = Math.min(D.z[1] - z0, z0 - D.z[0]) + 0.25 * zs;
            const r = Math.min(Math.min(sx, sy) * 0.24, room / (Math.abs(fa) + Math.abs(fb) + 1e-9)) * s.plane;
            v.patch3((p1, p2) => {
              const dx = (2 * p1 - 1) * r;
              const dy = (2 * p2 - 1) * r;
              return [a0 + dx, b0 + dy, z0 + fa * dx + fb * dy];
            }, 14, 14, 'p3-tplane', { bias: 0.035, outline: 'p3-edge teal', ghost: 'p3-edge teal ghost' });
          }
          if (s.grad > 0) {
            const g = Math.hypot(fa, fb);
            if (g > 1e-9) {
              v.floorArrow(a0, b0, a0 + fa * k2 * s.grad, b0 + fb * k2 * s.grad, 'ink');
              const len = Math.min(0.22 * Math.min(sx, sy), g * k2) * s.grad;
              v.arrow3([a0, b0, z0], [a0 + (fa / g) * len, b0 + (fb / g) * len, clamp(z0 + g * len, D.z[0], D.z[1])], 'ink', { sorted: true, bias: 0.12 });
            }
          }
          if (s.step) {
            // шаг: точка на поверхности (ΔF) и на касательной плоскости (dF); между ними — разница
            const r = s.step;
            const q = [a0 + r.d[0], b0 + r.d[1]];
            const zs1 = z0 + r.dF;
            const zp1 = z0 + r.df;
            v.floorArrow(a0, b0, q[0], q[1], 'ink');
            if (inZ(zs1)) {
              v.line3([[q[0], q[1], D.z[0]], [q[0], q[1], zs1]], 'drop', { bias: 0 });
              v.dot3(q[0], q[1], zs1, 'warm', 5, { bias: 0.15 });
            }
            if (inZ(zp1)) v.dot3(q[0], q[1], zp1, 'teal', 4.5, { bias: 0.16 });
            if (inZ(zs1) && inZ(zp1)) v.line3([[q[0], q[1], zp1], [q[0], q[1], zs1]], 'curve thick warm', { bias: 0.17 });
          }
          if (s.gradAt && s.cur) {
            const g = D.grads(s.cur);
            const q = [s.cur[D.a], s.cur[D.b]];
            const z = D.f2(q[0], q[1]);
            v.floorArrow(q[0], q[1], q[0] + g[0] * k2, q[1] + g[1] * k2, 'ink');
            if (inZ(z)) v.dot3(q[0], q[1], z, 'accent', 5, { bias: 0.12 });
          }
          if (s.cell) {
            const z = D.f2(s.cell[0], s.cell[1]);
            if (inZ(z)) {
              v.line3([[s.cell[0], s.cell[1], D.z[0]], [s.cell[0], s.cell[1], z]], 'drop', { bias: 0 });
              v.dot3(s.cell[0], s.cell[1], z, 'accent', 5.5, { bias: 0.15 });
            }
          }
          if (inZ(z0)) {
            v.line3([[a0, b0, z0], [a0, b0, D.z[0]]], 'drop', { bias: 0 });
            v.floorDot(a0, b0, 'ink', 3);
            v.dot3(a0, b0, z0, 'ink', 5.5, { bias: 0.1 });
          }
          v.render();
        },
      };
    }

    /* ---------- граф ---------- */
    function graphView(w) {
      const G = graphOf();
      const host = H('div', { class: 'tr-anim-plot alt', role: 'img', 'aria-label': L.graphAria });
      stage.appendChild(host);
      const pic = MC.trainerAnimViews.graphPicture(host, G, { lang, width: w });
      return {
        draw(s) {
          const sc = s.cur || D.s0;
          const fwd = tab === 'example' ? (s.cell ? 1 : s.fwd) : s.fwd;
          const bwd = tab === 'example' ? 0 : s.gradAt ? 1 : s.bwd;
          pic.draw({ x: sc, fwd, bwd });
        },
      };
    }

    // рисуем, как только блок попал в документ; пуск — когда он виден на экране
    let started = false;
    let seen = false;
    const start = () => {
      if (started || !el.isConnected || !open) return;
      started = true;
      build(seen);
    };
    let tries = 0;
    const attach = () => {
      if (!el.isConnected) {
        if (++tries < 120) requestAnimationFrame(attach);
        return;
      }
      start();
      if (!root.IntersectionObserver) return;
      const io = new root.IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        seen = true;
        if (!started) start();
        else if (!tl.playing() && t < 1 && !reduce && open && draw) setPlaying(true);
      }, { threshold: 0.2 });
      io.observe(el);
    };
    requestAnimationFrame(attach);
    return el;
  }

  MC.trainerAnimTotal = { STR, totalAnimData, totalGraph, mount, STAGES, _memo: memo };
})(typeof window !== 'undefined' ? window : globalThis);
