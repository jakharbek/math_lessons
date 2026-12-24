/* =====================================================================================
 * Тренажёр «Экстремумы»: лаборатория «Тест экстремума» (MC.extLab) — раздел #extremum-test, <div id="ex-test">.
 *
 *   calc — «Любая функция»: функция и множество ученика, разбор движком (MC.extSolve) и форматы, где это решают вручную;
 *   desc — «Куда скатится шарик»: спуск x ← x − η f′(x) из любой точки, полоса «откуда куда приходят», локальное и глобальное;
 *   ends — «Достигается ли»: те же функция и концы, но конец входит или нет; подход к невошедшему концу по шагам;
 *   flat — «Когда f″ молчит»: k x² ± xⁿ у нуля, размер окрестности, в которой верен вывод;
 *   tan  — «Касание линий»: точка идёт по условию, угол между градиентами, λ как цена условия;
 *   grid — «Перебор или производная»: худшая ошибка перебора у гладкой вершины, излома и иглы против метода Ньютона.
 * Выводы (say.*) собираются из посчитанных чисел. cardLink(p, ctx) — кнопка карточки задачи: открывает подходящую вкладку
 * с её данными. Чистая часть работает в Node.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const X = MC.expr;
  const E = MC.extremum;
  const N = MC.extEngine;
  const K = MC.lossKit;
  const { ix } = MC.extTexts;
  const R = String.raw;
  const doc = root.document;
  const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));

  /* ------------------------------------ спуск ------------------------------------ */
  /** Функция и окно, в котором её смотрят; free — ниже окна функция уходит в −∞, глобального минимума нет. */
  const HILL = {
    two: { f: '0.25x^4-x^2+0.3x', a: -2.3, b: 2.3, eta: 0.1, x0: 1.9 },
    waves: { f: '0.1x^2+sin(2x)', a: -7, b: 7, eta: 0.1, x0: 5 },
    cliff: { f: 'x^3-3x', a: -2.6, b: 2.6, eta: 0.05, x0: 2.2, free: true },
    shelf: { f: '0.25x^4-x^3/3', a: -1.2, b: 1.9, eta: 0.1, x0: -0.9 },
    corner: { f: 'abs(x)+0.2x', a: -2.5, b: 2.5, eta: 0.15, x0: 2 },
  };
  const cache = new Map();
  /** Модель холма: функция, производная, критические точки окна, самый низкий локальный минимум. */
  function hill(q) {
    const key = q.f + '|' + q.a + '|' + q.b;
    if (cache.has(key)) return cache.get(key);
    const ast = X.compile(q.f, ['x']).ast;
    const f = (x) => N.ev(ast, x);
    const d = N.der(ast, 'x');
    const g = (x) => { const v = N.ev(d, x); return Number.isFinite(v) ? v : (f(x + 1e-6) - f(x - 1e-6)) / 2e-6; };
    const pts = N.crit(ast, q.a, q.b).pts.filter((z) => z.x > q.a && z.x < q.b).map((z) => ({ x: z.x, y: z.y, kind: z.kind }));
    const mins = pts.filter((z) => z.kind === 'min');
    const low = mins.length ? mins.reduce((u, z) => (z.y < u.y ? z : u)) : null;
    const m = { q, ast, f, g, pts, mins, low };
    cache.set(key, m);
    return m;
  }
  /** Спуск: путь и итог — min (пришёл), stay (стоит на месте), turn (прыгает вокруг), away (ушёл из окна), slow (не дошёл). */
  function roll(m, x0, eta, n = 200) {
    const xs = [x0];
    const W = m.q.b - m.q.a;
    let end = 'slow';
    for (let i = 0; i < n; i++) {
      const x = xs[xs.length - 1];
      const s = -eta * m.g(x);
      const y = x + s;
      if (!Number.isFinite(y) || y < m.q.a - W || y > m.q.b + W) { end = 'away'; xs.push(y); break; }
      if (Math.abs(s) < 1e-9 * Math.max(1, Math.abs(x))) { end = 'min'; break; }
      xs.push(y);
    }
    const last = xs[xs.length - 1];
    let at = null;
    if (end !== 'away') {
      const c = m.pts.reduce((u, z) => (!u || Math.abs(z.x - last) < Math.abs(u.x - last) ? z : u), null);
      const tail = xs.slice(-12);
      const spread = Math.max(...tail) - Math.min(...tail);
      if (end === 'min') { at = c && Math.abs(c.x - last) < 1e-3 * W ? c : null; if (xs.length === 1) end = 'stay'; else if (at && at.kind !== 'min') end = 'shelf'; }
      else if (spread > 1e-3 * W && tail.some((x, i) => i > 1 && (x - tail[i - 1]) * (tail[i - 1] - tail[i - 2]) < 0)) { end = 'turn'; at = c; }
      else if (c && Math.abs(c.x - last) < 0.05 * W) { at = c; end = c.kind === 'min' ? (Math.abs(c.x - last) < 1e-3 * W ? 'min' : 'slow') : 'shelf'; }
    }
    return { xs, end, at, last };
  }
  /** Откуда куда приходят: n стартов по окну; доля стартов, попавших в самый низкий минимум. */
  function basins(m, eta, n = 90) {
    const list = Array.from({ length: n }, (_, i) => { const x = m.q.a + ((m.q.b - m.q.a) * (i + 0.5)) / n; const r = roll(m, x, eta, 200); return { x, to: r.end === 'min' && r.at ? (near(r.at.y, m.low.y) ? 'low' : 'loc') : r.end }; });
    return { list, low: list.filter((q) => q.to === 'low').length / n, loc: list.filter((q) => q.to === 'loc').length / n };
  }

  /* ------------------------------------ концы ------------------------------------ */
  const ENDS = { sq: 'x^2', hyp: '1/x', exp: 'x*exp(-x)', cub: 'x^3-3x', abs: 'abs(x-1)' };
  const setOf = (q) => (q.ca ? '[' : '(') + q.a + '; ' + q.b + (q.cb ? ']' : ')');

  /* ------------------------------------ молчание f″ ------------------------------------ */
  /** f = k x² + s xⁿ у нуля: тип точки и радиус, внутри которого она лучше всех соседей (Infinity — везде). */
  function flat(k, n, s) {
    const f = (x) => k * x * x + s * x ** n;
    let kind; let r = Infinity;
    if (k === 0) kind = n % 2 ? 'none' : s > 0 ? 'min' : 'max';
    else { kind = k > 0 ? 'min' : 'max'; if (n % 2 || Math.sign(k) !== s) r = Math.abs(k) ** (1 / (n - 2)); }
    return { f, kind, r: kind === 'none' ? 0 : r, dd: 2 * k, order: k === 0 ? n : 2 };
  }

  /* ------------------------------------ касание ------------------------------------ */
  const TAN = {
    prod: { f: 'x*y', g: 'x+y', c: '6' }, circ: { f: 'x+2y', g: 'x^2+y^2', c: '5' }, dist: { f: 'x^2+y^2', g: 'x+y', c: '4' }, four: { f: 'x*y', g: 'x^2+y^2', c: '8' },
  };
  const memo = new Map();
  function tan(spec) {
    const key = JSON.stringify(spec);
    if (memo.has(key)) return memo.get(key);
    const M = MC.extremum.dataOf({ kind: 'lagr', lagr: spec }).lm;
    const pl = M.plan;
    const [f, g, fx, fy, gx, gy] = [pl.f, pl.g, pl.fx, pl.fy, pl.gx, pl.gy].map((ast) => (x, y) => X.evaluate(ast, { x, y }));
    const ln = MC.extMap.lines(g, M.box, pl.c, 72);
    const out = { spec, M, pl, f, g, fx, fy, gx, gy, box: M.box, ln, way: MC.extMap.along(ln) };
    memo.set(key, out);
    return out;
  }
  /** Точка дороги по доле u ∈ [0; 1], градиенты и угол между прямыми, на которых они лежат. */
  function spot(m, u) {
    const S = m.way[m.way.length - 1].s;
    const q = m.way.reduce((a, z) => (Math.abs(z.s - u * S) < Math.abs(a.s - u * S) ? z : a));
    const [a, b, c, d] = [m.fx, m.fy, m.gx, m.gy].map((h) => h(q.x, q.y));
    const w = Math.abs(a * c + b * d) / (Math.hypot(a, b) * Math.hypot(c, d));
    return { x: q.x, y: q.y, z: m.f(q.x, q.y), fu: a, fv: b, gu: c, gv: d, ang: (Math.acos(Math.min(1, w)) * 180) / Math.PI };
  }
  /** Доля дороги, ближайшая к точке. */
  const placeOf = (m, p) => { const S = m.way[m.way.length - 1].s; return m.way.reduce((a, z) => (Math.hypot(z.x - p.x, z.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? z : a)).s / S; };
  /** Цена условия: рекорд при c + Δ и обещание λ·Δ. */
  function price(m) {
    const big = m.pl.M !== null;
    const v = big ? m.pl.M : m.pl.m;
    const l = m.pl.pts.find((q) => near(q.z, v)).l;
    const rows = [1, 0.1, 0.01].map((d) => { const p = N.lagr(m.pl.f, m.pl.g, m.pl.c + d); const w = big ? p.M : p.m; return { d, fact: w - v, prom: l * d }; });
    return { big, v, l, rows };
  }

  /* ------------------------------------ перебор ------------------------------------ */
  const TOP = {
    smooth: { a: 0, b: 1.5, f: (x) => x * Math.cos(x), d: (x) => Math.cos(x) - x * Math.sin(x), dd: (x) => -2 * Math.sin(x) - x * Math.cos(x), x: 0.8603335890193798, tex: R`x\cos x` },
    corner: { a: 0, b: 2, f: (x) => 1 - Math.abs(x - Math.SQRT1_2), x: Math.SQRT1_2, tex: R`1 - \left|x - \tfrac{\sqrt2}{2}\right|` },
    needle: { a: 0, b: 1, f: (x) => x * (1 - x) + Math.exp(-(((x - 0.77) / 0.004) ** 2)), x: null, tex: R`x(1-x) + e^{-\left(\frac{x-0.77}{0.004}\right)^2}` },
  };
  { // вершина иглы — деление отрезка пополам по знаку разности
    let [a, b] = [0.768, 0.772];
    for (let i = 0; i < 200; i++) { const [u, w] = [a + (b - a) / 3, b - (b - a) / 3]; if (TOP.needle.f(u) < TOP.needle.f(w)) a = u; else b = w; }
    TOP.needle.x = (a + b) / 2;
  }
  /** Перебор n точек с одинаковым шагом: лучшая найденная при сдвиге u ∈ [0; 1). */
  function scan(q, n, u) { const h = (q.b - q.a) / n; let best = -Infinity; let at = q.a; for (let i = 0; i < n; i++) { const x = q.a + (i + u) * h; const y = q.f(x); if (y > best) { best = y; at = x; } } return { at, best, err: q.f(q.x) - best }; }
  /** Худшая ошибка перебора при таком шаге: по всем сдвигам сетки. */
  const cost = (q, n) => { let w = 0; for (let i = 0; i < 60; i++) w = Math.max(w, scan(q, n, (i + 0.5) / 60).err); return w; };
  /** Метод Ньютона для f′ = 0: сколько шагов до ошибки значения меньше 10⁻¹². */
  function newton(q, x0) { let x = x0; const xs = [x]; for (let i = 0; i < 20 && Math.abs(q.d(x)) > 1e-12; i++) { x -= q.d(x) / q.dd(x); xs.push(x); } return xs; }

  /* ------------------------------------ тексты ------------------------------------ */
  const T = {
    tabsL: ['Опыты', 'Experiments', 'Tajribalar'],
    tabs: { calc: ['Любая функция', 'Any function', 'Istalgan funksiya'], desc: ['Куда скатится шарик', 'Where the ball rolls', 'Sharcha qayerga dumalaydi'], ends: ['Достигается ли', 'Is it attained', 'Erishiladimi'], flat: ['Когда f″ молчит', 'When f″ is silent', 'f″ jim bo‘lganda'], tan: ['Касание линий', 'Touching lines', 'Chiziqlar urinishi'], grid: ['Перебор или производная', 'Search or derivative', 'Saralash yoki hosila'] },
    lead: {
      calc: ['Введите функцию и множество. Тренажёр найдёт все критические точки, назовёт тип каждой и скажет, достигаются ли наибольшее и наименьшее значения.', 'Enter a function and a set. The trainer finds all the critical points, names the type of each and tells whether the greatest and the smallest values are attained.', 'Funksiya va to‘plamni kiriting. Trenajyor barcha kritik nuqtalarni topadi, har birining turini aytadi va eng katta hamda eng kichik qiymatlarga erishiladimi, bildiradi.'],
      desc: [R`Шарик делает шаги $x \leftarrow x - \eta f'(x)$: всё время вниз по склону. Он видит только наклон под собой, поэтому приходит в ближайшую низину, а не в самую глубокую.`, R`The ball makes steps $x \leftarrow x - \eta f'(x)$: always down the slope. It sees only the slope under itself, so it comes to a nearby valley and not to the deepest one.`, R`Sharcha $x \leftarrow x - \eta f'(x)$ qadamlar qiladi: doim qiyalikdan pastga. U faqat ostidagi qiyalikni ko‘radi, shuning uchun eng chuqur emas, yaqin pastlikka keladi.`],
      ends: ['Возьмите одну и ту же функцию и включайте или исключайте концы. Рекорд может исчезнуть, хотя сама функция не изменилась.', 'Take the same function and include or exclude the ends. The record may disappear although the function itself has not changed.', 'Bitta funksiyani oling va uchlarni kiriting yoki chiqaring. Funksiyaning o‘zi o‘zgarmasa ham, rekord yo‘qolishi mumkin.'],
      flat: [R`Функция $f(x) = kx^2 \pm x^n$ в нуле. Пока $k \ne 0$, решает квадрат. При $k = 0$ вторая производная молчит, и решает следующее слагаемое.`, R`The function $f(x) = kx^2 \pm x^n$ at zero. While $k \ne 0$, the square decides. At $k = 0$ the second derivative is silent and the next term decides.`, R`Nolda $f(x) = kx^2 \pm x^n$ funksiya. $k \ne 0$ bo‘lsa, kvadrat hal qiladi. $k = 0$ da ikkinchi hosila jim va keyingi qo‘shiluvchi hal qiladi.`],
      tan: [R`Идите по линии условия. Пока градиенты $\nabla f$ и $\nabla g$ смотрят в разные стороны, значение $f$ ещё меняется. В лучшей точке они лежат на одной прямой, и линия уровня касается условия.`, R`Walk along the constraint. While the gradients $\nabla f$ and $\nabla g$ point in different directions, the value of $f$ still changes. At the best point they lie on one line and the level line touches the constraint.`, R`Shart chizig‘i bo‘ylab yuring. $\nabla f$ va $\nabla g$ gradiyentlar turli tomonga qarar ekan, $f$ qiymati hali o‘zgaradi. Eng yaxshi nuqtada ular bitta to‘g‘ri chiziqda yotadi va sath chizig‘i shartga urinadi.`],
      grid: ['Можно просто перебрать много точек и взять лучшую. Посмотрите, сколько точек нужно для точного ответа и где перебор обманывает.', 'You can simply try many points and take the best one. See how many points an accurate answer needs and where the search deceives you.', 'Shunchaki ko‘p nuqtani sinab, eng yaxshisini olish mumkin. Aniq javob uchun nechta nuqta kerakligini va saralash qayerda aldashini ko‘ring.'],
    },
    f: ['Функция f(x)', 'Function f(x)', 'f(x) funksiya'], set: ['Множество', 'Set', 'To‘plam'], ex: ['Примеры', 'Examples', 'Misollar'], fn: ['Функция', 'Function', 'Funksiya'], own: ['Ваша задача', 'Your problem', 'Sizning masalangiz'],
    ball: ['Пустить шарик по этой функции', 'Roll the ball on this function', 'Sharchani shu funksiyada dumalatish'],
    hill: { two: ['Две низины', 'Two valleys', 'Ikki pastlik'], waves: ['Волны', 'Waves', 'To‘lqinlar'], cliff: ['Низина и обрыв', 'A valley and a cliff', 'Pastlik va jarlik'], shelf: ['Полка', 'A shelf', 'Tokcha'], corner: ['Излом', 'A corner', 'Sinish'] },
    x0: [R`Старт $x_0$`, R`Start $x_0$`, R`Start $x_0$`], eta: [R`Темп $\eta$`, R`Rate $\eta$`, R`Tezlik $\eta$`], n: ['Показать шагов', 'Steps shown', 'Ko‘rsatiladigan qadamlar'],
    lgD: [['путь шарика', 'итог', 'самая глубокая низина'], ['path of the ball', 'result', 'the deepest valley'], ['sharcha yo‘li', 'natija', 'eng chuqur pastlik']],
    strip: ['Откуда куда приходят', 'Where each start leads', 'Qayerdan qayerga keladi'],
    to: { low: ['в самую глубокую низину', 'to the deepest valley', 'eng chuqur pastlikka'], loc: ['в другую низину', 'to another valley', 'boshqa pastlikka'], oth: ['никуда не пришли', 'did not arrive', 'hech qayerga kelmadi'] },
    ca: ['Левый конец', 'Left end', 'Chap uchi'], cb: ['Правый конец', 'Right end', 'O‘ng uchi'], inn: ['входит', 'included', 'kiradi'], out: ['не входит', 'excluded', 'kirmaydi'], a: ['$a$', '$a$', '$a$'], b: ['$b$', '$b$', '$b$'],
    k: ['$k$', '$k$', '$k$'], deg: ['Степень $n$', 'Power $n$', '$n$ daraja'], sgn: ['Знак', 'Sign', 'Ishora'], zoom: ['Приблизить', 'Zoom in', 'Yaqinlashtirish'],
    lgF: [['$f$', '$kx^2$', 'где вывод верен'], ['$f$', '$kx^2$', 'where the conclusion holds'], ['$f$', '$kx^2$', 'xulosa to‘g‘ri joy']],
    pos: ['Место на линии', 'Place on the line', 'Chiziqdagi joy'], toBest: ['К лучшей точке', 'To the best point', 'Eng yaxshi nuqtaga'],
    th: { near: [['$x$', '$f(x)$'], ['$x$', '$f(x)$'], ['$x$', '$f(x)$']], price: [['условие сдвинули на', 'рекорд изменился на', R`обещание $\lambda\,\Delta c$`], ['constraint moved by', 'record changed by', R`promise $\lambda\,\Delta c$`], ['shart siljidi', 'rekord o‘zgardi', R`va’da $\lambda\,\Delta c$`]], grid: [['точек', 'худшая ошибка', 'меньше прежней в'], ['points', 'worst error', 'smaller than before by'], ['nuqtalar', 'eng yomon xato', 'oldingidan kichik (marta)']] },
    lgT: [['условие', R`$\nabla f$`, R`$\nabla g$`, 'линия уровня'], ['constraint', R`$\nabla f$`, R`$\nabla g$`, 'level line'], ['shart', R`$\nabla f$`, R`$\nabla g$`, 'sath chizig‘i']],
    top: { smooth: ['Гладкая вершина', 'A smooth top', 'Silliq cho‘qqi'], corner: ['Излом', 'A corner', 'Sinish'], needle: ['Игла', 'A needle', 'Igna'] },
    pts: ['Точек перебора', 'Points tried', 'Saralash nuqtalari'], lgG: [['проверенные точки', 'лучшая из них', 'настоящий максимум'], ['points tried', 'the best of them', 'the true maximum'], ['tekshirilgan nuqtalar', 'ularning eng yaxshisi', 'haqiqiy maksimum']],
    link: ['Открыть в лаборатории', 'Open in the lab', 'Laboratoriyada ochish'], alt: ['График опыта', 'Graph of the experiment', 'Tajriba grafigi'],
  };
  const EXAMPLES = [['x^3-3x', '[-2; 3]'], ['x*exp(-x)', '[0; inf)'], ['x+4/x', '(0; inf)'], ['abs(x^2-4)', '[-3; 3]'], ['x^2/(x^2+1)', '(-inf; inf)'], ['x-2ln(x)', '(0; 5]'], ['sin(x)+x/2', '[0; 6]']];

  /* ------------------------------------ выводы ------------------------------------ */
  const three = (lang, a) => a[ix(lang)];
  const say = {
    desc(m, r, B, x0, eta, lang) {
      const nt = (v) => K.tex(v, lang, 3);
      const n = r.xs.length - 1;
      const out = [];
      const at = r.at;
      const low = m.low;
      const isLow = at && at.kind === 'min' && low && near(at.y, low.y);
      const pc = Math.round(B.low * 100);
      if (r.end === 'min' && at) {
        out.push(three(lang, [`Из $x_0 = ${nt(x0)}$ шарик пришёл в точку $x \\approx ${nt(at.x)}$, где $f \\approx ${nt(at.y)}$. Это локальный минимум.`, `From $x_0 = ${nt(x0)}$ the ball came to $x \\approx ${nt(at.x)}$, where $f \\approx ${nt(at.y)}$. This is a local minimum.`, `$x_0 = ${nt(x0)}$ dan sharcha $x \\approx ${nt(at.x)}$ nuqtaga keldi, u yerda $f \\approx ${nt(at.y)}$. Bu lokal minimum.`]));
        if (m.q.free) out.push(three(lang, ['Глобального минимума у этой функции нет: левее обрыва она уходит в минус бесконечность.', 'This function has no global minimum: to the left of the cliff it goes to minus infinity.', 'Bu funksiyaning global minimumi yo‘q: jarlikdan chapda u minus cheksizlikka ketadi.']));
        else if (m.mins.length > 1) out.push(isLow ? three(lang, ['Это самая глубокая низина в окне, но шарик об этом не знает: ему повезло со стартом.', 'This is the deepest valley in the window, but the ball does not know it: the start was lucky.', 'Bu oynadagi eng chuqur pastlik, lekin sharcha buni bilmaydi: startga omad keldi.']) : three(lang, [`Глубже есть низина $x \\approx ${nt(low.x)}$, там $f \\approx ${nt(low.y)}$. Из этого старта шарик до неё не доходит.`, `There is a deeper valley at $x \\approx ${nt(low.x)}$ with $f \\approx ${nt(low.y)}$. From this start the ball does not reach it.`, `Chuqurroq pastlik $x \\approx ${nt(low.x)}$ da, u yerda $f \\approx ${nt(low.y)}$. Bu startdan sharcha unga yetmaydi.`]));
      } else if (r.end === 'shelf' && at) out.push(three(lang, [`Шарик застрял у $x = ${nt(at.x)}$: наклон там почти нулевой, и шаги становятся крошечными. Но это не минимум: дальше функция ещё ниже.`, `The ball is stuck near $x = ${nt(at.x)}$: the slope is almost zero there and the steps become tiny. But it is not a minimum: the function goes lower farther on.`, `Sharcha $x = ${nt(at.x)}$ yaqinida qolib ketdi: u yerda qiyalik deyarli nol va qadamlar juda kichik. Lekin bu minimum emas: undan nariga funksiya yana pasayadi.`]));
      else if (r.end === 'stay') out.push(three(lang, ['Шарик стоит на месте: наклон в точке старта равен нулю. Так бывает и на вершине.', 'The ball does not move: the slope at the start is zero. This also happens on a peak.', 'Sharcha joyida turibdi: startdagi qiyalik nolga teng. Cho‘qqida ham shunday bo‘ladi.']));
      else if (r.end === 'turn' && at && Math.min(Math.abs(m.g(at.x - 1e-4)), Math.abs(m.g(at.x + 1e-4))) > 1e-2) out.push(three(lang, [`Шарик прыгает через излом $x = ${nt(at.x)}$ и не успокаивается: наклон у излома не уменьшается, поэтому и шаги не становятся короче. Меньший $\\eta$ только сузит прыжки.`, `The ball jumps over the corner $x = ${nt(at.x)}$ and does not settle: the slope near a corner does not decrease, so the steps do not get shorter. A smaller $\\eta$ only narrows the jumps.`, `Sharcha $x = ${nt(at.x)}$ sinish ustidan sakrayveradi va tinchimaydi: sinish yaqinida qiyalik kamaymaydi, shuning uchun qadamlar ham qisqarmaydi. Kichikroq $\\eta$ faqat sakrashlarni toraytiradi.`]));
      else if (r.end === 'turn') out.push(three(lang, [`Шарик прыгает через низину${at ? ` $x \\approx ${nt(at.x)}$` : ''} и не успокаивается: шаг слишком велик. Уменьшите $\\eta$.`, `The ball jumps over the valley${at ? ` $x \\approx ${nt(at.x)}$` : ''} and does not settle: the step is too large. Decrease $\\eta$.`, `Sharcha${at ? ` $x \\approx ${nt(at.x)}$` : ''} pastlik ustidan sakrayveradi va tinchimaydi: qadam juda katta. $\\eta$ ni kamaytiring.`]));
      else if (r.end === 'away') out.push(m.q.free && r.last < m.q.a ? three(lang, ['Шарик упал с обрыва: слева функция уходит в минус бесконечность, и спускаться можно вечно.', 'The ball fell off the cliff: on the left the function goes to minus infinity and one can descend forever.', 'Sharcha jardan qulab tushdi: chapda funksiya minus cheksizlikka ketadi va abadiy pastga tushish mumkin.']) : three(lang, ['Шарик улетел из окна: шаг слишком велик. Уменьшите $\\eta$.', 'The ball flew out of the window: the step is too large. Decrease $\\eta$.', 'Sharcha oynadan uchib chiqdi: qadam juda katta. $\\eta$ ni kamaytiring.']));
      else out.push(three(lang, [`За $${n}$ шагов шарик ещё не дошёл: он у точки $x \\approx ${nt(r.last)}$. Увеличьте $\\eta$.`, `In $${n}$ steps the ball has not arrived yet: it is near $x \\approx ${nt(r.last)}$. Increase $\\eta$.`, `$${n}$ qadamda sharcha hali yetib kelmadi: u $x \\approx ${nt(r.last)}$ yaqinida. $\\eta$ ni oshiring.`]));
      if (m.mins.length > 1) out.push(three(lang, [`В самую глубокую низину приводят ${pc} % стартов из окна.`, `${pc}% of the starts in the window lead to the deepest valley.`, `Oynadagi startlarning ${pc} % i eng chuqur pastlikka olib keladi.`]));
      return out;
    },
    ends(z, q, lang) {
      const X0 = MC.extSolve.TXT[['ru', 'en', 'uz'][ix(lang)]];
      const out = z.say.filter((s) => ![X0.none, X0.up, X0.dn, X0.noX, X0.scan].includes(s)).slice(0, 2);
      const inside = z.poles.some((x) => x >= q.a && x <= q.b);
      if (q.ca && q.cb && !inside) out.push(three(lang, ['Отрезок закрыт, функция на нём непрерывна. По теореме Вейерштрасса оба рекорда обязаны достигаться.', 'The segment is closed and the function is continuous on it. By the extreme value theorem both records must be attained.', 'Kesma yopiq, funksiya unda uzluksiz. Veyershtrass teoremasiga ko‘ra ikkala rekordga ham albatta erishiladi.']));
      else if (z.sup.has && z.inf.has) out.push(three(lang, ['Теорема Вейерштрасса здесь ничего не обещает, но оба рекорда всё же достигаются.', 'The extreme value theorem promises nothing here, yet both records are attained.', 'Veyershtrass teoremasi bu yerda hech narsa va’da qilmaydi, lekin ikkala rekordga ham erishiladi.']));
      else out.push(three(lang, [inside ? 'Внутри есть разрыв, поэтому теорема Вейерштрасса не работает.' : 'Конец не входит, поэтому теорема Вейерштрасса не работает.', inside ? 'There is a break inside, so the extreme value theorem does not work.' : 'An end is excluded, so the extreme value theorem does not work.', inside ? 'Ichkarida uzilish bor, shuning uchun Veyershtrass teoremasi ishlamaydi.' : 'Uchi kirmaydi, shuning uchun Veyershtrass teoremasi ishlamaydi.']));
      return out;
    },
    flat(k, n, s, lang) {
      const F = flat(k, n, s);
      const nt = (v) => K.tex(v, lang, 3);
      const nm = three(lang, { max: ['максимум', 'a maximum', 'maksimum'], min: ['минимум', 'a minimum', 'minimum'], none: ['', '', ''] }[F.kind]);
      const out = [];
      if (k === 0) {
        out.push(three(lang, [`$f''(0) = 0$: признак молчит. Первая ненулевая производная имеет номер $${n}$.`, `$f''(0) = 0$: the test is silent. The first nonzero derivative has the number $${n}$.`, `$f''(0) = 0$: alomat jim. Noldan farqli birinchi hosilaning raqami $${n}$.`]));
        out.push(F.kind === 'none' ? three(lang, ['Номер нечётный: слева и справа функция идёт по разные стороны от $f(0)$. Экстремума нет.', 'The number is odd: on the left and on the right the function is on different sides of $f(0)$. No extremum.', 'Raqam toq: chapda va o‘ngda funksiya $f(0)$ ning turli tomonida. Ekstremum yo‘q.']) : three(lang, [`Номер чётный, знак — ${s > 0 ? 'плюс' : 'минус'}: в нуле ${nm}.`, `The number is even and the sign is ${s > 0 ? 'plus' : 'minus'}: ${nm} at zero.`, `Raqam juft, ishora — ${s > 0 ? 'plyus' : 'minus'}: nolda ${nm}.`]));
      } else {
        out.push(three(lang, [`$f''(0) = 2k = ${nt(2 * k)}$, поэтому в нуле ${nm}.`, `$f''(0) = 2k = ${nt(2 * k)}$, so there is ${nm} at zero.`, `$f''(0) = 2k = ${nt(2 * k)}$, shuning uchun nolda ${nm}.`]));
        out.push(F.r === Infinity ? three(lang, ['Оба слагаемых тянут в одну сторону, поэтому нуль лучше всех точек сразу: экстремум ещё и глобальный.', 'Both terms pull the same way, so zero is better than all the points at once: the extremum is global as well.', 'Ikkala qo‘shiluvchi bir tomonga tortadi, shuning uchun nol birdaniga barcha nuqtalardan yaxshi: ekstremum global ham.']) : three(lang, [`Но это верно только для соседей: при $|x| < ${nt(F.r)}$. Дальше сильнее $x^${n}$, и нуль уже не лучший.`, `But this holds only for the neighbours: for $|x| < ${nt(F.r)}$. Farther away $x^${n}$ is stronger and zero is no longer the best.`, `Lekin bu faqat qo‘shnilar uchun to‘g‘ri: $|x| < ${nt(F.r)}$ da. Undan nariga $x^${n}$ kuchliroq va nol endi eng yaxshi emas.`]));
        if (F.r < 0.5) out.push(three(lang, ['Чем меньше $|k|$, тем теснее эта окрестность. При $k = 0$ она исчезает, и признак молчит.', 'The smaller $|k|$, the tighter this neighbourhood. At $k = 0$ it vanishes and the test is silent.', '$|k|$ qancha kichik bo‘lsa, bu atrof shuncha tor. $k = 0$ da u yo‘qoladi va alomat jim.']));
      }
      return out;
    },
    tan(m, q, lang) {
      const nt = (v, d = 3) => K.tex(v, lang, d);
      const P = price(m);
      const on = q.ang < 1.5;
      const best = near(q.z, m.pl.M === null ? NaN : m.pl.M, 1e-3) || near(q.z, m.pl.m === null ? NaN : m.pl.m, 1e-3);
      const out = [on ? three(lang, [`Градиенты лежат на одной прямой: сдвиг вдоль условия почти не меняет $f$. Здесь $f \\approx ${nt(q.z)}$${best ? ', и это рекорд' : ''}.`, `The gradients lie on one line: a shift along the constraint hardly changes $f$. Here $f \\approx ${nt(q.z)}$${best ? ', and this is a record' : ''}.`, `Gradiyentlar bitta to‘g‘ri chiziqda: shart bo‘ylab siljish $f$ ni deyarli o‘zgartirmaydi. Bu yerda $f \\approx ${nt(q.z)}$${best ? ', va bu rekord' : ''}.`]) : three(lang, [`Угол между прямыми градиентов равен ${Math.round(q.ang)}°. Значит, вдоль условия ещё можно и увеличить $f$, и уменьшить: сейчас $f \\approx ${nt(q.z)}$.`, `The angle between the lines of the gradients is ${Math.round(q.ang)}°. So along the constraint $f$ can still be both increased and decreased: now $f \\approx ${nt(q.z)}$.`, `Gradiyentlar chiziqlari orasidagi burchak ${Math.round(q.ang)}°. Demak, shart bo‘ylab $f$ ni hali oshirish ham, kamaytirish ham mumkin: hozir $f \\approx ${nt(q.z)}$.`])];
      const r = P.rows[2];
      out.push(three(lang, [`${P.big ? 'Наибольшее' : 'Наименьшее'} значение равно $${nt(P.v)}$, а $\\lambda = ${nt(P.l)}$. Это цена условия: сдвиньте $c$ на $${nt(0.01)}$, и рекорд изменится примерно на $${nt(r.prom, 5)}$ (на деле $${nt(r.fact, 5)}$).`, `The ${P.big ? 'greatest' : 'smallest'} value is $${nt(P.v)}$ and $\\lambda = ${nt(P.l)}$. This is the price of the constraint: move $c$ by $${nt(0.01)}$ and the record changes by about $${nt(r.prom, 5)}$ (in fact $${nt(r.fact, 5)}$).`, `Eng ${P.big ? 'katta' : 'kichik'} qiymat $${nt(P.v)}$, $\\lambda = ${nt(P.l)}$. Bu shartning narxi: $c$ ni $${nt(0.01)}$ ga siljiting, rekord taxminan $${nt(r.prom, 5)}$ ga o‘zgaradi (aslida $${nt(r.fact, 5)}$).`]));
      return out;
    },
    grid(id, n, lang) {
      const q = TOP[id];
      const s = scan(q, n, 0.5);
      const e = (v) => K.tex(+v.toPrecision(3), lang, 5);
      const nt = (v) => K.tex(v, lang, 5);
      const out = [three(lang, [`Перебор из $${n}$ точек нашёл $${nt(s.best)}$ при $x \\approx ${nt(s.at)}$. Настоящий максимум равен $${nt(q.f(q.x))}$, ошибка $${e(s.err)}$.`, `The search over $${n}$ points found $${nt(s.best)}$ at $x \\approx ${nt(s.at)}$. The true maximum is $${nt(q.f(q.x))}$, the error is $${e(s.err)}$.`, `$${n}$ nuqtali saralash $x \\approx ${nt(s.at)}$ da $${nt(s.best)}$ ni topdi. Haqiqiy maksimum $${nt(q.f(q.x))}$ ga teng, xato $${e(s.err)}$.`])];
      if (id === 'smooth') { const k = newton(q, 1).length - 1; out.push(three(lang, [`У гладкой вершины график плоский, поэтому точек вдвое больше — ошибка вчетверо меньше. А уравнение $f'(x) = 0$ метод Ньютона решает из точки $x = 1$ за $${k}$ шага с точностью до двенадцати знаков.`, `A smooth top is flat, so twice as many points give a four times smaller error. Meanwhile Newton’s method solves $f'(x) = 0$ from $x = 1$ in $${k}$ steps to twelve digits.`, `Silliq cho‘qqi yassi, shuning uchun nuqtalar ikki baravar ko‘paysa, xato to‘rt marta kamayadi. $f'(x) = 0$ tenglamani esa Nyuton usuli $x = 1$ dan $${k}$ qadamda o‘n ikki xona aniqlikda yechadi.`])); }
      if (id === 'corner') out.push(three(lang, ['У излома график острый: точек вдвое больше — ошибка лишь вдвое меньше. Производной в вершине нет, поэтому её ищут среди точек, где $f\'$ не существует.', 'A corner is sharp: twice as many points give only a two times smaller error. There is no derivative at the top, so look for it among the points where $f\'$ does not exist.', 'Sinish o‘tkir: nuqtalar ikki baravar ko‘paysa, xato faqat ikki marta kamayadi. Cho‘qqida hosila yo‘q, shuning uchun uni $f\'$ mavjud bo‘lmagan nuqtalar orasidan izlang.']));
      if (id === 'needle') out.push(Math.abs(s.at - q.x) > 0.02 ? three(lang, ['Перебор прошёл мимо иглы и уверенно назвал не ту точку. По его числам этого не заметить.', 'The search missed the needle and confidently named the wrong point. Its numbers do not show it.', 'Saralash ignani o‘tkazib yubordi va ishonch bilan noto‘g‘ri nuqtani aytdi. Uning sonlaridan buni payqab bo‘lmaydi.']) : s.err > 1e-3 ? three(lang, ['Одна из точек задела склон иглы, но вершину перебор не нашёл. Уточнить её помогает производная: начните с этой точки.', 'One of the points touched the slope of the needle, but the search did not find the top. The derivative refines it: start from this point.', 'Nuqtalardan biri igna yonbag‘riga tegdi, lekin saralash cho‘qqini topmadi. Uni hosila aniqlaydi: shu nuqtadan boshlang.']) : three(lang, ['На этот раз точка попала на иглу. При другом числе точек перебор может снова её не заметить.', 'This time a point hit the needle. With another number of points the search may miss it again.', 'Bu safar nuqta ignaga tushdi. Nuqtalar soni boshqacha bo‘lsa, saralash uni yana payqamasligi mumkin.']));
      return out;
    },
  };

  /* ------------------------------------ задача в лабораторию ------------------------------------ */
  /** Вкладка и данные для открытой задачи; null — подходящего опыта нет. */
  function fromProblem(p) {
    const o = p[p.kind];
    const M = E.dataOf(p).lm;
    if (['crit', 'kink', 'second'].includes(p.kind)) return { tab: 'calc', f: o.f, set: '(-inf; inf)' };
    if (p.kind === 'seg') return { tab: 'calc', f: o.f, set: `[${o.a}; ${o.b}]` };
    if (p.kind === 'line') return { tab: 'calc', f: o.f, set: E.setSrc ? E.setSrc(M.set) : o.set };
    if (p.kind === 'param') return { tab: 'calc', f: X.toText(M.plan.F), set: '(-inf; inf)' };
    if (p.kind === 'opt') return { tab: 'calc', f: X.toText(M.plan.f), set: E.setSrc(M.set) };
    if (p.kind === 'lagr') return { tab: 'tan', own: { f: o.f, g: o.g, c: String(o.c) } };
    return null;
  }

  /* ------------------------------------ интерфейс ------------------------------------ */
  const live = [];
  function mount(host, lang) {
    const names = Object.keys(T.tabs);
    const U = K.ui(lang, 'extremum-lab', { tab: 'calc', f: EXAMPLES[0][0], set: EXAMPLES[0][1], h: 'two', x0: 1.9, eta: 0.1, n: 40, ownF: null, e: 'sq', a: -1, b: 2, ca: true, cb: false, k: 0.5, deg: 4, s: -1, z: 0, g: 'prod', u: 0.25, own: null, top: 'smooth', pts: 12 });
    const { H, pref: P, rich, btn, seg, slide, table, concl, t } = U;
    const C = MC.limitChart;
    const nf = (v) => MC.extViews.nf(v, lang, 4);
    const tx = (v, d) => '$' + U.tex(v, d) + '$';
    const legend = (a) => H('p', { class: 'lm-leg' }, a.filter(Boolean).map(([c, s]) => H('span', null, H('i', { class: c }), s.includes('$') ? rich(s) : s)));
    const out$ = () => H('div', { 'aria-live': 'polite' });
    const stage = (draw) => { const el = H('div', { class: 'ls-stage lm-fig' }); const paint = () => el.replaceChildren(draw(Math.min(720, el.clientWidth || 560))); if (root.ResizeObserver) { let w = 0; new root.ResizeObserver(() => { const n = el.clientWidth; if (n && Math.abs(n - w) > 2) { w = n; paint(); } }).observe(el); } return { el, paint }; };
    const go = (p) => { if (p) root.location.hash = 'share=' + MC.extTrainer._pure.encodeShare([p], 'train'); };
    const D = lang === 'en' ? '.' : ',';
    const T$ = (f, v = ['x']) => X.toTeX(X.compile(f, v).ast, D);
    const own$ = () => P.ownF && X.compile(P.ownF.f, ['x']).ok;
    if (P.h === 'own' ? !own$() : !HILL[P.h]) P.h = 'two';
    if (P.g === 'own' ? !P.own : !TAN[P.g]) P.g = 'prod';
    if (!ENDS[P.e]) P.e = 'sq';
    if (!TOP[P.top]) P.top = 'smooth';
    let tabs = null;
    const S0 = {
      calc(body) {
        const out = H('div', { 'aria-live': 'polite', class: 'lm-calc' });
        const attr = { type: 'text', class: 'tk-txt', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', translate: 'no' };
        const inF = H('input', Object.assign({ value: P.f }, attr));
        const inS = H('input', Object.assign({ value: P.set, size: '12' }, attr));
        const fld = (e, l) => H('label', { class: 'tk-cf' }, H('span', { class: 'tr-label' }, t(l)), e);
        let timer = 0;
        function draw() {
          U.save();
          const z = MC.extSolve.analyse(P.f, P.set, lang);
          if (!z.ok) { out.replaceChildren(H('p', { class: 'tr-msg bad' }, z.err)); return; }
          const r = MC.extSolve.report(z, lang, { width: Math.min(640, out.clientWidth || 560), go });
          const mins = z.pts.filter((q) => q.kind === 'min');
          const ball = !mins.length ? null : H('p', { class: 'lm-how' }, btn(t(T.ball), () => {
            const [u, w] = [Math.max(z.set.a, Math.min(...z.pts.map((q) => q.x)) - 2), Math.min(z.set.b, Math.max(...z.pts.map((q) => q.x)) + 2)];
            P.ownF = { f: P.f, a: +u.toFixed(3), b: +w.toFixed(3) }; P.h = 'own'; P.eta = 0.05; P.x0 = +(u + (w - u) * 0.9).toFixed(3); tabs.go('desc');
          }));
          out.replaceChildren(...[r.head, r.say, r.pic, r.table, r.how, ball].filter(Boolean));
        }
        const later = () => { P.f = inF.value; P.set = inS.value; root.clearTimeout(timer); timer = root.setTimeout(() => { if (out.isConnected) draw(); }, 260); };
        [inF, inS].forEach((i) => i.addEventListener('input', later));
        const put = (f, s) => { inF.value = P.f = f; inS.value = P.set = s; draw(); };
        body.append(H('div', { class: 'ls-ctl row lm-calc-in' }, fld(inF, T.f), fld(inS, T.set)), H('div', { class: 'nn-custom-btns lm-ex' }, H('span', { class: 'tr-label' }, t(T.ex)), EXAMPLES.map(([f, s]) => btn('$' + T$(f).replace(/\\dfrac/g, '\\frac') + '$', () => put(f, s)))), out);
        draw();
      },
      desc(body) {
        const out = out$();
        const ctl = H('div', { class: 'ls-ctl row' });
        const fm = H('div', { class: 'lm-res' });
        const q = () => (P.h === 'own' ? P.ownF : HILL[P.h]);
        const M = () => hill(q());
        let B = null; let bk = '';
        const L = t(T.lgD);
        const st = stage((W) => {
          const m = M();
          const r = roll(m, P.x0, P.eta);
          const [a, b] = [m.q.a, m.q.b];
          const xs = r.xs.slice(0, P.n + 1).filter((x) => x >= a && x <= b);
          const cur = xs[xs.length - 1];
          const dots = xs.slice(0, -1).map((x) => ({ x, y: m.f(x), cls: 'v', r: 3.2 }));
          if (m.low && !m.q.free) dots.push({ x: m.low.x, y: m.low.y, cls: 'lim', r: 7, open: true });
          if (cur != null) dots.push({ x: cur, y: m.f(cur), cls: 'cur', r: 6 });
          return C.pic({ W, H: Math.round(Math.min(360, Math.max(240, W * 0.55))), xr: [a, b], fs: [{ f: m.f, cls: 'c-m', dense: 4 }], seg: xs.slice(1).map((x, i) => ({ x1: xs[i], y1: m.f(xs[i]), x2: x, y2: m.f(x), cls: 'thin' })), dots, xl: 'x', yl: 'f', nf, alt: t(T.alt), onx: (x) => { P.x0 = +x.toFixed(3); sx.set(P.x0); draw(); } });
        });
        const strip = H('div', { class: 'ex-basin' });
        let [sx, se] = [null, null];
        function ui() {
          const h = q();
          if (!(P.x0 >= h.a && P.x0 <= h.b)) P.x0 = h.x0 != null ? h.x0 : +(h.a + (h.b - h.a) * 0.9).toFixed(3);
          sx = slide(t(T.x0), h.a, h.b, 0.01, P.x0, (v) => { P.x0 = v; draw(); });
          se = slide(t(T.eta), 0.01, 1, 0.01, P.eta, (v) => { P.eta = v; draw(); });
          const sn = slide(t(T.n), 0, 200, 1, P.n, (v) => { P.n = v; draw(); }, 0);
          ctl.replaceChildren(sx.el, se.el, sn.el);
          fm.replaceChildren(H('div', { class: 'lm-res-f' }, MC.math.tex('f(x) = ' + T$(h.f), true)));
        }
        function draw() {
          U.save();
          const m = M();
          const key = m.q.f + m.q.a + P.eta;
          if (key !== bk) { B = m.low ? basins(m, P.eta) : { list: [], low: 0 }; bk = key; }
          strip.replaceChildren(H('p', { class: 'tr-label' }, t(T.strip)), H('div', { class: 'ex-basin-bar', 'aria-hidden': 'true' }, H('span', null, U.txt(m.q.a, 2)), H('div', null, B.list.map((z) => H('i', { class: z.to === 'low' ? 'low' : z.to === 'loc' ? 'loc' : 'oth' }))), H('span', null, U.txt(m.q.b, 2))), legend(Object.keys(T.to).filter((k) => B.list.some((z) => (k === 'oth' ? z.to !== 'low' && z.to !== 'loc' : z.to === k))).map((k) => ['bs ' + k, t(T.to[k])])));
          strip.hidden = !B.list.length;
          out.replaceChildren(concl(say.desc(m, roll(m, P.x0, P.eta), B, P.x0, P.eta, lang).join(' ')));
          st.paint();
        }
        body.append(seg(t(T.fn), (own$() ? [['own', t(T.own)]] : []).concat(Object.keys(HILL).map((k) => [k, t(T.hill[k])])), () => P.h, (v) => { P.h = v; const h = q(); P.x0 = h.x0 != null ? h.x0 : P.x0; P.eta = h.eta || 0.05; ui(); draw(); }).el, fm, ctl, legend([['pt', L[0]], ['pt cur', L[1]], P.h !== 'cliff' && ['ring', L[2]]]), st.el, strip, out);
        ui();
        draw();
      },
      ends(body) {
        const out = out$();
        const fig = H('div', { class: 'ls-stage' });
        const tb = H('div');
        const sa = slide(t(T.a), -3, 3, 0.5, P.a, (v) => { P.a = v; if (P.b <= v) { P.b = Math.min(4, v + 1); sb.set(P.b); } draw(); }, 1);
        const sb = slide(t(T.b), -2.5, 4, 0.5, P.b, (v) => { P.b = v; if (P.a >= v) { P.a = Math.max(-3, v - 1); sa.set(P.a); } draw(); }, 1);
        const io = [[true, t(T.inn)], [false, t(T.out)]];
        function draw() {
          U.save();
          const z = MC.extSolve.analyse(ENDS[P.e], setOf(P), lang);
          if (!z.ok) { fig.replaceChildren(); tb.replaceChildren(); out.replaceChildren(H('p', { class: 'tr-msg bad' }, z.err)); return; }
          const r = MC.extSolve.report(z, lang, { width: Math.min(640, fig.clientWidth || 560) });
          fig.replaceChildren(r.head, r.pic);
          // подход к невошедшему концу, у которого стоит недостигнутая граница
          const F = (x) => N.ev(z.ast, x);
          const bad = [z.sup, z.inf].find((s) => !s.has);
          const ends = [[P.a, 1, P.ca], [P.b, -1, P.cb]].filter((e) => !e[2]);
          const e = bad && ends.find(([x, s]) => { const v = F(x + s * 1e-7); return Number.isFinite(bad.v) ? near(v, bad.v, 1e-3) : Math.abs(v) > 1e3 && Math.sign(v) === Math.sign(bad.v); });
          tb.replaceChildren(...(e ? [table(t(T.th.near), [0.1, 0.01, 0.001, 0.0001].map((h) => [tx(e[0] + e[1] * h, 6), tx(F(e[0] + e[1] * h), 6)]))] : []));
          out.replaceChildren(concl(say.ends(z, P, lang).join(' ')));
        }
        body.append(seg(t(T.fn), Object.keys(ENDS).map((k) => [k, '$' + T$(ENDS[k]).replace(/\\dfrac/g, '\\frac') + '$']), () => P.e, (v) => { P.e = v; draw(); }).el, H('div', { class: 'ls-ctl row' }, sa.el, sb.el), H('div', { class: 'ls-ctl row' }, seg(t(T.ca), io, () => P.ca, (v) => { P.ca = v; draw(); }).el, seg(t(T.cb), io, () => P.cb, (v) => { P.cb = v; draw(); }).el), fig, tb, out);
        draw();
      },
      flat(body) {
        const out = out$();
        const fm = H('div', { class: 'lm-res' });
        const L = t(T.lgF);
        const st = stage((W) => {
          const F = flat(P.k, P.deg, P.s);
          // окно — чуть шире окрестности, где вывод верен; высота — по значениям внутри неё, иначе старшая степень всё сплющит
          const own = F.r > 0 && Number.isFinite(F.r) ? Math.min(2, 1.7 * F.r) : P.k ? 2 : 1;
          const w = own * 10 ** -P.z;
          const top = (z) => Math.max(...Array.from({ length: 41 }, (_, i) => Math.abs(F.f(-z + (z * i) / 20))));
          const h = (w > F.r && F.r > 0 ? 4 * top(F.r) : 1.15 * top(w)) || 1;
          return C.pic({ W, H: Math.round(Math.min(360, Math.max(240, W * 0.55))), xr: [-w, w], yr: [-h, h], fs: (P.k ? [{ f: (x) => P.k * x * x, cls: 'thin dash' }] : []).concat({ f: F.f, cls: 'c-l' }), bandX: F.r > 0 ? [[-Math.min(F.r, w), Math.min(F.r, w), 'win']] : [], hl: [{ y: 0, cls: 'lim' }], dots: [{ x: 0, y: 0, cls: 'cur', r: 5 }], xl: 'x', yl: 'f', nf, alt: t(T.alt) });
        });
        const sk = slide(t(T.k), -2, 2, 0.05, P.k, (v) => { P.k = Math.abs(v) < 1e-9 ? 0 : v; draw(); }, 2);
        const sz = slide(t(T.zoom), 0, 2, 0.05, P.z, (v) => { P.z = v; draw(); }, 2);
        const val = sz.el.querySelector('output, .fig-val, .val');
        if (val) val.hidden = true;
        function draw() {
          U.save();
          const k = P.k ? (P.k === 1 ? '' : P.k === -1 ? '-' : U.tex(P.k, 3)) + 'x^2' : '';
          fm.replaceChildren(H('div', { class: 'lm-res-f' }, MC.math.tex('f(x) = ' + k + (P.s > 0 ? (k ? '+' : '') : '-') + 'x^' + P.deg, true)));
          out.replaceChildren(concl(say.flat(P.k, P.deg, P.s, lang).join(' ')));
          st.paint();
        }
        body.append(H('div', { class: 'ls-ctl row' }, sk.el, sz.el), H('div', { class: 'ls-ctl row' }, seg(t(T.deg), [3, 4, 5, 6].map((n) => [n, String(n)]), () => P.deg, (v) => { P.deg = v; draw(); }).el, seg(t(T.sgn), [[1, '$+x^n$'], [-1, '$-x^n$']], () => P.s, (v) => { P.s = v; draw(); }).el, btn('$k = 0$', () => { P.k = 0; sk.set(0); draw(); })), fm, legend([['l', L[0]], ['m0', L[1]], ['win', L[2]]]), st.el, out);
        draw();
      },
      tan(body) {
        const out = out$();
        const fm = H('div', { class: 'lm-res' });
        const tb = H('div');
        const L = t(T.lgT);
        const m = () => tan(P.g === 'own' ? P.own : TAN[P.g]);
        const su = slide(t(T.pos), 0, 1, 0.005, P.u, (v) => { P.u = v; draw(); }, 2);
        const val = su.el.querySelector('output, .fig-val, .val');
        if (val) val.hidden = true;
        const st = stage((W) => {
          const M = m();
          const q = spot(M, P.u);
          return MC.extMap.pic({ W: Math.min(W, 520), eq: true, f: M.f, box: M.box, levels: MC.extMap.levels(M.f, M.box, 8, [q.z]), hot: [q.z], con: M.ln, arr: [{ x: q.x, y: q.y, u: q.fu, v: q.fv, cls: 'gf', L: 46, label: '∇f' }, { x: q.x, y: q.y, u: q.gu, v: q.gv, cls: 'gg', L: 30, label: q.ang < 14 ? '' : '∇g' }], dots: [{ x: q.x, y: q.y, cls: 'cur', r: 5 }], nf, alt: t(T.alt), onxy: (x, y) => { P.u = placeOf(M, { x, y }); su.set(P.u); draw(); } });
        });
        function sel() {
          const M = m();
          const s = M.spec;
          fm.replaceChildren(H('div', { class: 'lm-res-f' }, MC.math.tex('f = ' + T$(s.f, ['x', 'y']) + R`,\quad ` + T$(s.g, ['x', 'y']) + ' = ' + T$(s.c, []), true)));
          tb.replaceChildren(table(t(T.th.price), price(M).rows.map((r) => [tx(r.d, 3), tx(r.fact, 5), tx(r.prom, 5)])));
        }
        function draw() { U.save(); out.replaceChildren(concl(say.tan(m(), spot(m(), P.u), lang).join(' '))); st.paint(); }
        const best = () => { const M = m(); const v = M.pl.M !== null ? M.pl.M : M.pl.m; P.u = placeOf(M, M.pl.pts.find((q) => near(q.z, v))); su.set(P.u); draw(); };
        const lab = (s) => '$' + T$(s.f, ['x', 'y']) + '$, $' + T$(s.g, ['x', 'y']) + ' = ' + T$(s.c, []) + '$';
        body.append(seg(t(T.fn), (P.own ? [['own', t(T.own)]] : []).concat(Object.keys(TAN).map((k) => [k, lab(TAN[k])])), () => P.g, (v) => { P.g = v; sel(); draw(); }).el, fm, H('div', { class: 'ls-ctl row' }, su.el, btn(t(T.toBest), best)), legend([['t', L[0]], ['r', L[1]], ['t', L[2]], ['m0', L[3]]]), st.el, out, tb);
        sel();
        draw();
      },
      grid(body) {
        const out = out$();
        const fm = H('div', { class: 'lm-res' });
        const tb = H('div');
        const L = t(T.lgG);
        const q = () => TOP[P.top];
        const st = stage((W) => {
          const g = q();
          const n = P.pts;
          const s = scan(g, n, 0.5);
          const dots = Array.from({ length: n }, (_, i) => { const x = g.a + ((i + 0.5) * (g.b - g.a)) / n; return { x, y: g.f(x), cls: 'v', r: n > 60 ? 2 : 3.4 }; });
          return C.pic({ W, H: Math.round(Math.min(360, Math.max(240, W * 0.55))), xr: [g.a, g.b], fs: [{ f: g.f, cls: 'c-m', dense: P.top === 'needle' ? 12 : 3 }], dots: dots.concat({ x: g.x, y: g.f(g.x), cls: 'lim', r: 7, open: true }, { x: s.at, y: s.best, cls: 'r', r: 5 }), xl: 'x', yl: 'f', nf, alt: t(T.alt) });
        });
        const sn = slide(t(T.pts), 3, 200, 1, P.pts, (v) => { P.pts = v; draw(); }, 0);
        function sel() {
          fm.replaceChildren(H('div', { class: 'lm-res-f' }, MC.math.tex('f(x) = ' + q().tex + R`,\quad x \in [` + q().a + (lang === 'en' ? R`,\ ` : R`;\ `) + U.tex(q().b, 2) + ']', true)));
          let was = null;
          tb.replaceChildren(table(t(T.th.grid), [10, 20, 40, 80, 160].map((n) => { const e = cost(q(), n); const r = was === null ? '' : tx(was / e, 1); was = e; return [tx(n, 0), tx(+e.toPrecision(3), 5), r]; })));
        }
        function draw() { U.save(); out.replaceChildren(concl(say.grid(P.top, P.pts, lang).join(' '))); st.paint(); }
        body.append(seg(t(T.fn), Object.keys(TOP).map((k) => [k, t(T.top[k])]), () => P.top, (v) => { P.top = v; sel(); draw(); }).el, fm, H('div', { class: 'ls-ctl row' }, sn.el), legend([['pt', L[0]], ['pt r', L[1]], ['ring', L[2]]]), st.el, out, tb);
        sel();
        draw();
      },
    };
    tabs = U.tabs(names.map((k) => [k, t(T.tabs[k])]), t(T.tabsL), (k, body) => { body.append(H('p', { class: 'ls-lead' }, rich(t(T.lead[k])))); S0[k](body); });
    host.replaceChildren(H('div', { class: 'rl ls-lab lm-lab ex-lab' }, tabs.bar, tabs.body));
    tabs.go(names.includes(P.tab) ? P.tab : names[0]);
    live.push({ open(p) {
      const z = fromProblem(p);
      if (!z) return;
      if (z.tab === 'calc') { P.f = z.f; P.set = z.set; }
      if (z.tab === 'tan') { P.own = z.own; P.g = 'own'; P.u = 0.25; }
      tabs.go(z.tab);
    } });
  }
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('ex-test') || ['plot', 'two'].includes(p.kind)) return null;
    const b = MC.ui.button(K.pick((ctx && ctx.lang) || MC.lang, T.link), { small: true, icon: 'links', onclick: () => {
      autoMount();
      live.forEach((q) => q.open(p));
      doc.getElementById('ex-test').scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }
  function autoMount() {
    const host = doc && doc.getElementById('ex-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, MC.lang || 'ru');
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);
  MC.extLab = { HILL, hill, roll, basins, ENDS, setOf, flat, TAN, tan, spot, placeOf, price, TOP, scan, cost, newton, say, T, EXAMPLES, fromProblem, mount, cardLink };
})(typeof window !== 'undefined' ? window : globalThis);
