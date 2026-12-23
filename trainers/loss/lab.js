/* =====================================================================================
 * Тренажёр «Функции потерь»: лаборатория «Тест Loss» (MC.lossLab) — раздел #loss-test, <div id="ls-test">.
 *
 *   curves — «Кривые и сигналы»: потери и их производные рядом (регрессия — по ошибке e, классификация — по запасу z при y = 1);
 *   out    — «Выбросы»: одна прямая под MSE, MAE и Huber, последнюю точку можно портить;
 *   sat    — «Насыщение»: один нейрон учится из неудачного старта с MSE и с BCE;
 *   rare   — «Редкий класс»: BCE, взвешенная BCE и focal на одних данных — полнота, точность, доля верных;
 *   mid    — «К чему сходится»: лучшее постоянное предсказание у каждой функции потерь на числах ученика;
 *   val    — «Когда остановиться»: потери на обучении и на проверке.
 * Случайные числа — Mulberry32 (одинаковы при каждом открытии); выводы (say.*) собираются из посчитанных чисел.
 * cardLink(p, ctx) — кнопка карточки задачи: открывает подходящую вкладку. Чистая часть работает в Node.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const K = MC.lossKit;
  const { pick, tex, rng } = K;
  const doc = root.document;
  const sig = (z) => 1 / (1 + Math.exp(-z));
  const soft = (z) => (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z)));
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

  /* ------------------------------------ кривые ------------------------------------ */
  /** Регрессия: e = ŷ − y; классификация: y = 1, z — оценка до сигмоиды. d — производная по аргументу. */
  const REG = {
    mse: { f: (e) => e * e, d: (e) => 2 * e, n: 'MSE' },
    mae: { f: Math.abs, d: Math.sign, n: 'MAE' },
    huber: { f: (e, p) => (Math.abs(e) <= p.kappa ? 0.5 * e * e : p.kappa * (Math.abs(e) - p.kappa / 2)), d: (e, p) => Math.max(-p.kappa, Math.min(p.kappa, e)), n: 'Huber' },
    logcosh: { f: (e) => Math.abs(e) + Math.log1p(Math.exp(-2 * Math.abs(e))) - Math.LN2, d: Math.tanh, n: 'log-cosh' },
    quantile: { f: (e, p) => (e > 0 ? (1 - p.tau) * e : -p.tau * e), d: (e, p) => (e > 0 ? 1 - p.tau : e < 0 ? -p.tau : 0), n: 'Quantile' },
  };
  const CLS = {
    bce: { f: (z) => soft(-z), d: (z) => -sig(-z), n: 'BCE' },
    mse: { f: (z) => sig(-z) ** 2, d: (z) => -2 * sig(-z) * sig(z) * sig(-z), n: 'MSE' },
    focal: { f: (z, p) => sig(-z) ** p.gamma * soft(-z), d: (z, p) => { const [a, q] = [sig(z), sig(-z)]; return -(q ** p.gamma) * (p.gamma * a * soft(-z) + q); }, n: 'Focal' },
    hinge: { f: (z) => Math.max(0, 1 - z), d: (z) => (z < 1 ? -1 : 0), n: 'Hinge' },
  };
  const FAM = { reg: REG, cls: CLS };
  /** Скачки производных: на рисунке линия в них рвётся. */
  const JUMP = { mae: [0], quantile: [0], hinge: [1] };
  const CC = ['c0', 'c1', 'c2', 'c3', 'c4'];

  /* ------------------------------------ выбросы ------------------------------------ */
  const OX = [1, 2, 3, 4, 5, 6, 7, 8];
  const OY = [2.1, 2.9, 4.2, 4.8, 6.1, 6.9, 8.1, 8.9];
  /** Прямая с наименьшими потерями: MSE — точно, MAE и Huber — взвешенными наименьшими квадратами до сходимости. */
  function fit(kind, xs, ys, kappa = 1) {
    let [w, b] = [0, 0];
    let om = xs.map(() => 1);
    for (let k = 0; k < (kind === 'mse' ? 1 : 400); k++) {
      const S = om.reduce((s, v) => s + v, 0);
      const mx = xs.reduce((s, x, i) => s + om[i] * x, 0) / S;
      const my = ys.reduce((s, y, i) => s + om[i] * y, 0) / S;
      w = xs.reduce((s, x, i) => s + om[i] * (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x, i) => s + om[i] * (x - mx) ** 2, 0);
      b = my - w * mx;
      om = xs.map((x, i) => { const e = Math.abs(w * x + b - ys[i]); return kind === 'mae' ? 1 / Math.max(e, 1e-6) : Math.min(1, kappa / Math.max(e, 1e-12)); });
    }
    return { w, b };
  }
  const lossOn = (kind, q, xs, ys, kappa = 1) => mean(xs.map((x, i) => REG[kind].f(q.w * x + q.b - ys[i], { kappa })));
  function outliers(last, kappa) {
    const ys = OY.slice(0, -1).concat(last);
    const base = fit('mse', OX, OY);
    return { xs: OX, ys, base, fits: Object.fromEntries(['mse', 'mae', 'huber'].map((k) => [k, fit(k, OX, ys, kappa)])) };
  }

  /* ------------------------------------ насыщение ------------------------------------ */
  /** Вход x = 1, цель y = 1: z = w + b, оба получают один градиент; кривая ответа a по шагам. */
  function saturate(z0, eta, n) {
    const go = (d) => { let z = z0; const a = [sig(z)]; for (let i = 0; i < n; i++) { z -= 2 * eta * d(z); a.push(sig(z)); } return a; };
    const r = { mse: go(CLS.mse.d), bce: go(CLS.bce.d) };
    const first = (a) => { const i = a.findIndex((v) => v >= 0.9); return i < 0 ? null : i; };
    return Object.assign(r, { at: { mse: first(r.mse), bce: first(r.bce) }, n });
  }

  /* ------------------------------------ редкий класс ------------------------------------ */
  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }
  /** 400 примеров с одним признаком: у обычных — вокруг 0, у редких — вокруг 1,6. */
  function rareData(share, seed = 7) {
    const r = rng(seed);
    const n = 400;
    const k = Math.max(4, Math.round(n * share));
    return Array.from({ length: n }, (_, i) => ({ y: i < k ? 1 : 0, x: (i < k ? 1.6 : 0) + 0.8 * gauss(r) }));
  }
  function trainRare(kind, D, o) {
    let [w, b] = [0, 0];
    const v = [0, 0];
    const m = [0, 0];
    for (let t = 1; t <= 600; t++) {
      let [gw, gb] = [0, 0];
      D.forEach((q) => {
        const z = w * q.x + b;
        const s = q.y ? z : -z; // запас: для отрицательного примера — с обратным знаком
        let g = kind === 'focal' ? CLS.focal.d(s, o) : CLS.bce.d(s);
        if (kind === 'wbce' && q.y) g *= o.omega;
        if (!q.y) g = -g;
        gw += (g * q.x) / D.length;
        gb += g / D.length;
      });
      [gw, gb].forEach((g, i) => { m[i] = 0.9 * m[i] + 0.1 * g; v[i] = 0.999 * v[i] + 0.001 * g * g; const d = (0.05 * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8); if (i) b -= d; else w -= d; });
    }
    let [tp, fp, fn, tn] = [0, 0, 0, 0];
    D.forEach((q) => { const p = w * q.x + b > 0; if (p && q.y) tp++; else if (p) fp++; else if (q.y) fn++; else tn++; });
    return { w, b, tp, fp, fn, tn, acc: (tp + tn) / D.length, rec: tp / (tp + fn), prec: tp + fp ? tp / (tp + fp) : null, cut: -b / w };
  }
  function rareRun(share, omega, gamma) {
    const D = rareData(share);
    return { D, k: D.filter((q) => q.y).length, n: D.length, r: Object.fromEntries(['bce', 'wbce', 'focal'].map((k) => [k, trainRare(k, D, { omega, gamma })])) };
  }

  /* ------------------------------------ лучшая константа ------------------------------------ */
  const quantileOf = (a, t) => { const s = a.slice().sort((x, y) => x - y); const h = t * s.length; const i = Math.ceil(h - 1e-9); return Math.abs(h - Math.round(h)) < 1e-9 && i >= 1 && i < s.length ? [s[i - 1], s[i]] : [s[Math.max(0, i - 1)], s[Math.max(0, i - 1)]]; };
  function centers(a, tau) { return { mse: [mean(a), mean(a)], mae: quantileOf(a, 0.5), quantile: quantileOf(a, tau) }; }
  const listOf = (s) => String(s).split(/[\s;]+/).filter(Boolean).map((x) => Number(x.replace(',', '.').replace('−', '-')));

  /* ------------------------------------ обучение и проверка ------------------------------------ */
  /** Многочлен степени deg (базис Лежандра) по 12 шумным точкам синуса, градиентный спуск; потери — MSE. */
  function overfit(deg, seed = 3) {
    const r = rng(seed);
    const phi = (x) => { const p = [1, x]; for (let k = 2; k <= deg; k++) p.push(((2 * k - 1) * x * p[k - 1] - (k - 1) * p[k - 2]) / k); return p.slice(0, deg + 1).map((v, k) => v * Math.sqrt(2 * k + 1)); };
    const make = (n) => Array.from({ length: n }, () => { const x = 2 * r() - 1; return { f: phi(x), y: Math.sin(3 * x) + 0.35 * gauss(r) }; });
    const [A, B] = [make(12), make(60)];
    const c = Array(deg + 1).fill(0);
    const out = (q) => q.f.reduce((s, v, k) => s + v * c[k], 0);
    const L = (D) => mean(D.map((q) => (out(q) - q.y) ** 2));
    const eta = 0.35 / Math.max(...A.map((q) => q.f.reduce((s, v) => s + v * v, 0)));
    const pts = [];
    const N = 20000;
    let next = 1;
    pts.push({ t: 0, a: L(A), b: L(B) });
    for (let t = 1; t <= N; t++) {
      const e = A.map((q) => out(q) - q.y);
      for (let k = 0; k <= deg; k++) c[k] -= eta * (2 / A.length) * A.reduce((s, q, i) => s + e[i] * q.f[k], 0);
      if (t >= next || t === N) { pts.push({ t, a: L(A), b: L(B) }); next = Math.max(t + 1, t * 1.12); }
    }
    return { pts, best: pts.reduce((x, q) => (q.b < x.b ? q : x)), last: pts[pts.length - 1] };
  }

  /* ------------------------------------ тексты ------------------------------------ */
  const T = {
    link: ['Тест Loss: открыть эту тему', 'Loss Test: open this topic', 'Loss testi: shu mavzuni ochish'], tabsL: ['Части лаборатории', 'Parts of the laboratory', 'Laboratoriya qismlari'],
    tabs: { curves: ['Кривые и сигналы', 'Curves and signals', 'Egri chiziqlar va signallar'], out: ['Выбросы', 'Outliers', 'Chetlanishlar'], sat: ['Насыщение', 'Saturation', 'To‘yinish'], rare: ['Редкий класс', 'The rare class', 'Kam uchraydigan sinf'], mid: ['К чему сходится', 'What it converges to', 'Nimaga yaqinlashadi'], val: ['Когда остановиться', 'When to stop', 'Qachon to‘xtash kerak'] },
    lead: {
      curves: ['На первом графике сами потери, на втором их производная — сигнал, который получит модель. Высота кривой и сила сигнала — разные вещи.', 'The first plot is the loss itself, the second is its derivative: that is the signal the model gets. The height of the curve and the strength of the signal are different things.', 'Birinchi grafikda yo‘qotishning o‘zi, ikkinchisida uning hosilasi — model oladigan signal. Egri chiziq balandligi va signal kuchi — boshqa-boshqa narsalar.'],
      out: ['Семь точек лежат почти на прямой, восьмую можно испортить. Каждая функция потерь проводит свою лучшую прямую.', 'Seven points lie almost on a line, the eighth can be spoiled. Each loss function draws its own best line.', 'Yetti nuqta deyarli to‘g‘ri chiziqda yotadi, sakkizinchisini buzish mumkin. Har bir yo‘qotish funksiyasi o‘zining eng yaxshi chizig‘ini o‘tkazadi.'],
      sat: ['Один нейрон должен ответить 1, а стартует с уверенного «нет». Одинаковый старт и одинаковый $\\eta$, разные потери. $\\mathrm{MSE}=(a-y)^2$.', 'One neuron has to answer 1 but starts from a confident “no”. The same start and the same $\\eta$, different losses. $\\mathrm{MSE}=(a-y)^2$.', 'Bitta neyron 1 deb javob berishi kerak, lekin ishonchli «yo‘q»dan boshlaydi. Boshlanish va $\\eta$ bir xil, yo‘qotishlar turlicha. $\\mathrm{MSE}=(a-y)^2$.'],
      rare: ['400 примеров с одним признаком: обычные около 0, редкие около 1,6. Три модели учатся на одних данных и отличаются только потерями.', '400 examples with one feature: ordinary ones are near 0, rare ones near 1.6. Three models are trained on the same data and differ only in the loss.', 'Bitta belgili 400 misol: oddiylari 0 atrofida, kam uchraydiganlari 1,6 atrofida. Uch model bir xil ma’lumotda o‘qitiladi va faqat yo‘qotishi bilan farq qiladi.'],
      mid: ['Модель без входа может назвать только одно число $c$. Какое число потери считают лучшим?', 'A model without an input can name only one number $c$. Which number does the loss consider the best?', 'Kirishsiz model faqat bitta $c$ sonini ayta oladi. Yo‘qotish qaysi sonni eng yaxshi deb hisoblaydi?'],
      val: ['Многочлен учится на 12 шумных точках, а проверяют его на 60 других. Потери на обучении падают всегда, на проверке — не всегда.', 'A polynomial is trained on 12 noisy points and checked on 60 others. The training loss always falls, the validation loss does not.', 'Ko‘phad 12 ta shovqinli nuqtada o‘qitiladi, boshqa 60 tasida tekshiriladi. O‘qitishdagi yo‘qotish doim tushadi, tekshiruvdagisi doim emas.'],
    },
    fam: ['Задача', 'Task', 'Masala'], reg: ['Число', 'A number', 'Son'], cls: ['Класс, $y=1$', 'A class, $y=1$', 'Sinf, $y=1$'], show: ['Показать', 'Show', 'Ko‘rsatish'], e: ['Ошибка $e=\\hat y-y$', 'Error $e=\\hat y-y$', 'Xato $e=\\hat y-y$'], z: ['Оценка $z$', 'Score $z$', 'Baho $z$'], fn: ['Функция', 'Function', 'Funksiya'], loss: ['Потери', 'Loss', 'Yo‘qotish'], sg: ['Сигнал', 'Signal', 'Signal'], grow: ['Потери растут', 'The loss grows', 'Yo‘qotish o‘sadi'],
    left: ['влево', 'to the left', 'chapga'], right: ['вправо', 'to the right', 'o‘ngga'], none: ['никуда', 'nowhere', 'hech qayerga'],
    last: ['Восьмая точка $y_8$', 'The eighth point $y_8$', 'Sakkizinchi nuqta $y_8$'], kappa: ['Порог Huber $\\kappa$', 'Huber threshold $\\kappa$', 'Huber chegarasi $\\kappa$'], tau: ['Квантиль $\\tau$', 'Quantile $\\tau$', 'Kvantil $\\tau$'], gamma: ['Показатель $\\gamma$', 'Exponent $\\gamma$', 'Ko‘rsatkich $\\gamma$'], line: ['Прямая', 'Line', 'To‘g‘ri chiziq'], slopeC: ['Наклон ушёл на', 'The slope moved by', 'Qiyalik siljidi'], fix: ['Вернуть точку', 'Restore the point', 'Nuqtani qaytarish'],
    z0: ['Старт $z_0$', 'Start $z_0$', 'Boshlanish $z_0$'], eta: ['Темп обучения $\\eta$', 'Learning rate $\\eta$', 'O‘qitish tezligi $\\eta$'], steps: ['Шагов', 'Steps', 'Qadamlar'], stepAx: ['шаг', 'step', 'qadam'], a: ['ответ a', 'answer a', 'javob a'], to9: ['Шагов до $a\\ge0{,}9$', 'Steps to $a\\ge0.9$', '$a\\ge0{,}9$ gacha qadamlar'], end: ['Ответ в конце', 'The answer at the end', 'Oxiridagi javob'], never: ['не дошёл', 'not reached', 'yetmadi'],
    share: ['Доля редких, %', 'Share of rare ones, %', 'Kamlar ulushi, %'], om: ['Вес редкого $\\omega$', 'Weight of a rare one $\\omega$', 'Kam misol vazni $\\omega$'], acc: ['Верных ответов', 'Correct answers', 'To‘g‘ri javoblar'], rec: ['Найдено редких', 'Rare ones found', 'Topilgan kamlar'], prec: ['Верных среди «редкий»', 'Correct among “rare”', '«Kam» deganlardan to‘g‘risi'], cut: ['Граница по $x$', 'Boundary in $x$', '$x$ bo‘yicha chegara'], wb: ['BCE с весом', 'Weighted BCE', 'Vaznli BCE'], swarm: ['Примеры на оси признака: сверху редкие, снизу обычные; линии — границы трёх моделей', 'Examples on the feature axis: rare ones above, ordinary ones below; the lines are the boundaries of the three models', 'Belgi o‘qidagi misollar: yuqorida kamlar, pastda oddiylar; chiziqlar — uch model chegaralari'],
    nums: ['Числа', 'Numbers', 'Sonlar'], badN: ['Нужно от 2 до 20 чисел через пробел.', 'From 2 to 20 numbers separated by spaces are needed.', 'Bo‘sh joy bilan ajratilgan 2 tadan 20 tagacha son kerak.'], bestC: ['Лучшее $c$', 'The best $c$', 'Eng yaxshi $c$'], what: ['Что это', 'What it is', 'Bu nima'], mean: ['среднее', 'the mean', 'o‘rtacha'], med: ['медиана', 'the median', 'mediana'], qn: ['квантиль', 'the quantile', 'kvantil'],
    deg: ['Степень многочлена', 'Degree of the polynomial', 'Ko‘phad darajasi'], tr: ['обучение', 'training', 'o‘qitish'], va: ['проверка', 'validation', 'tekshiruv'], logt: ['шаги, log₁₀', 'steps, log₁₀', 'qadamlar, log₁₀'], stop: ['лучшая остановка', 'the best stop', 'eng yaxshi to‘xtash'], from: ['от', 'from', ''], kLoss: ['Потери', 'Loss', 'Yo‘qotish'], best: ['В лучшей точке', 'At the best point', 'Eng yaxshi nuqtada'], fin: ['В конце', 'At the end', 'Oxirida'], start: ['В начале', 'At the start', 'Boshida'],
    altC: ['Кривые функций потерь', 'Curves of the loss functions', 'Yo‘qotish funksiyalari egri chiziqlari'], altD: ['Производные функций потерь', 'Derivatives of the loss functions', 'Yo‘qotish funksiyalari hosilalari'],
  };
  const word = (g, lang) => pick(lang, Math.abs(g) < 1e-9 ? T.none : g > 0 ? T.right : T.left);
  const pc = (v, lang) => tex(100 * v, lang, 1) + (lang === 'en' ? '\\%' : '\\ \\%');
  const say = {
    curves(fam, on, x, p, lang) {
      const F = FAM[fam];
      const rows = on.map((k) => ({ k, n: F[k].n, g: F[k].d(x, p) }));
      const n = (v) => tex(v, lang, 4);
      if (!rows.length) return pick(lang, ['Выберите хотя бы одну функцию.', 'Choose at least one function.', 'Kamida bitta funksiyani tanlang.']);
      const [a, b] = [rows.reduce((q, r) => (Math.abs(r.g) > Math.abs(q.g) ? r : q)), rows.reduce((q, r) => (Math.abs(r.g) < Math.abs(q.g) ? r : q))];
      const sides = new Set(rows.filter((r) => Math.abs(r.g) > 1e-9).map((r) => Math.sign(r.g)));
      const s1 = sides.size === 1 ? pick(lang, [`Все выбранные потери растут в одну сторону — ${word([...sides][0], lang)}, поэтому и шаг у них в одну сторону. `, `All the chosen losses grow the same way, ${word([...sides][0], lang)}, so their steps go the same way too. `, `Tanlangan yo‘qotishlarning hammasi bir tomonga — ${word([...sides][0], lang)} o‘sadi, shuning uchun qadami ham bir tomonga. `]) : '';
      if (a.k === b.k || Math.abs(a.g) - Math.abs(b.g) < 1e-9) return s1 + pick(lang, [`Сигнал здесь $${n(a.g)}$.`, `The signal here is $${n(a.g)}$.`, `Bu yerda signal $${n(a.g)}$.`]);
      return s1 + pick(lang, [`Сильнее всех сигналит ${a.n}: $${n(a.g)}$, слабее всех ${b.n}: $${n(b.g)}$. Разница — в длине шага.`, `${a.n} gives the strongest signal, $${n(a.g)}$, and ${b.n} the weakest, $${n(b.g)}$. The difference is in the length of the step.`, `Eng kuchli signal ${a.n} da: $${n(a.g)}$, eng kuchsizi ${b.n} da: $${n(b.g)}$. Farq — qadam uzunligida.`]);
    },
    out(O, lang) {
      const d = (k) => O.fits[k].w - O.base.w;
      const n = (v) => tex(v, lang, 3);
      const e = O.ys[7] - (O.fits.mae.w * 8 + O.fits.mae.b);
      if (Math.abs(O.ys[7] - OY[7]) < 1e-9) return pick(lang, [`Выброса нет, и три прямые почти совпадают: наклоны $${n(O.fits.mse.w)}$, $${n(O.fits.mae.w)}$ и $${n(O.fits.huber.w)}$. Испортите точку.`, `There is no outlier and the three lines almost coincide: the slopes are $${n(O.fits.mse.w)}$, $${n(O.fits.mae.w)}$ and $${n(O.fits.huber.w)}$. Spoil the point.`, `Chetlanish yo‘q va uch chiziq deyarli ustma-ust: qiyaliklar $${n(O.fits.mse.w)}$, $${n(O.fits.mae.w)}$ va $${n(O.fits.huber.w)}$. Nuqtani buzing.`]);
      return pick(lang, [`Из-за одной точки наклон прямой MSE изменился на $${n(d('mse'))}$, у MAE — на $${n(d('mae'))}$, у Huber — на $${n(d('huber'))}$. Для MSE сигнал точки равен $2e$ и растёт с ошибкой, у MAE он не больше $1$, у Huber — не больше $\\kappa$. От прямой MAE эта точка отстоит на $${n(Math.abs(e))}$.`, `Because of one point the slope of the MSE line changed by $${n(d('mse'))}$, that of MAE by $${n(d('mae'))}$, that of Huber by $${n(d('huber'))}$. With MSE the signal of a point is $2e$ and grows with the error, with MAE it is at most $1$, with Huber at most $\\kappa$. The point is $${n(Math.abs(e))}$ away from the MAE line.`, `Bitta nuqta tufayli MSE chizig‘i qiyaligi $${n(d('mse'))}$ ga, MAE niki $${n(d('mae'))}$ ga, Huber niki $${n(d('huber'))}$ ga o‘zgardi. MSE da nuqta signali $2e$ va xato bilan o‘sadi, MAE da $1$ dan, Huber da $\\kappa$ dan oshmaydi. Nuqta MAE chizig‘idan $${n(Math.abs(e))}$ uzoqda.`]);
    },
    sat(z0, S, lang) {
      const n = (v, d = 4) => tex(v, lang, d);
      const r = CLS.bce.d(z0) / CLS.mse.d(z0);
      const f = (k) => (S.at[k] == null ? pick(lang, [`за $${S.n}$ шагов не дошла до $0{,}9$ (ответ $${n(S[k][S.n])}$)`, `has not reached $0.9$ in $${S.n}$ steps (the answer is $${n(S[k][S.n])}$)`, `$${S.n}$ qadamda $0{,}9$ ga yetmadi (javob $${n(S[k][S.n])}$)`]) : pick(lang, [`дошла до $0{,}9$ на шаге $${S.at[k]}$`, `reached $0.9$ at step $${S.at[k]}$`, `$${S.at[k]}$-qadamda $0{,}9$ ga yetdi`]));
      return pick(lang, [`На старте сигнал BCE сильнее в $${n(r, 1)}$ ${MC.loss.raz(n(r, 1))}. Модель с BCE ${f('bce')}, модель с MSE ${f('mse')}. Цель у них одна, разница только в силе сигнала.`, `At the start the signal of BCE is $${n(r, 1)}$ times as strong. The model with BCE ${f('bce')}, the model with MSE ${f('mse')}. Their goal is the same, only the strength of the signal differs.`, `Boshida BCE signali $${n(r, 1)}$ barobar kuchliroq. BCE li model ${f('bce')}, MSE li model ${f('mse')}. Maqsad bitta, farq faqat signal kuchida.`]);
    },
    rare(Q, lang) {
      const [a, b] = [Q.r.bce, Q.r.wbce];
      const no = 1 - Q.k / Q.n;
      const F = Q.r.focal;
      const close = (x, y, d) => Math.abs(x.tp - y.tp) <= d && Math.abs(x.fp - y.fp) <= d;
      const parts = [
        [`Ответ «всегда нет» дал бы $${pc(no, lang)}$ верных` + (no >= 0.8 ? ', поэтому доля верных здесь почти ничего не говорит. ' : '. '), `The answer “always no” would give $${pc(no, lang)}$ correct` + (no >= 0.8 ? ', so the share of correct answers says almost nothing here. ' : '. '), `«Doim yo‘q» javobi $${pc(no, lang)}$ to‘g‘ri berardi` + (no >= 0.8 ? ', shuning uchun to‘g‘ri javoblar ulushi bu yerda deyarli hech narsa demaydi. ' : '. ')],
        close(a, b, 0) ? [`BCE и взвешенная BCE находят поровну: $${a.tp}$ из $${Q.k}$ редких, ложных тревог — $${a.fp}$. Увеличьте $\\omega$, чтобы пропуск редкого стал дороже. `, `BCE and weighted BCE find the same: $${a.tp}$ of $${Q.k}$ rare ones, false alarms: $${a.fp}$. Increase $\\omega$ to make a missed rare one more expensive. `, `BCE va vaznli BCE teng topadi: $${Q.k}$ ta kam misoldan $${a.tp}$ tasi, yolg‘on signal — $${a.fp}$ ta. Kam misolni o‘tkazib yuborish qimmatroq bo‘lishi uchun $\\omega$ ni oshiring. `]
          : [`BCE находит $${a.tp}$ из $${Q.k}$ редких, взвешенная — $${b.tp}$, но ложных тревог у неё $${b.fp}$ против $${a.fp}$. Вес не улучшает модель, он меняет цену ошибок, а значит и цель. `, `BCE finds $${a.tp}$ of $${Q.k}$ rare ones, the weighted one $${b.tp}$, but it has $${b.fp}$ false alarms against $${a.fp}$. The weight does not improve the model, it changes the price of the errors and hence the goal. `, `BCE $${Q.k}$ tadan $${a.tp}$ kam misolni topadi, vaznlisi $${b.tp}$ tasini, lekin unda yolg‘on signal $${b.fp}$ ta, BCE da $${a.fp}$ ta. Vazn modelni yaxshilamaydi, u xatolar narxini, demak maqsadni o‘zgartiradi. `],
        close(a, F, 2) ? ['Focal ответила почти как BCE: $\\gamma$ приглушает лёгкие примеры обоих классов одинаково и не делает редкий класс дороже.', 'Focal answered almost like BCE: $\\gamma$ damps the easy examples of both classes alike and does not make the rare class more expensive.', 'Focal deyarli BCE kabi javob berdi: $\\gamma$ ikkala sinfning oson misollarini birdek so‘ndiradi va kam sinfni qimmatroq qilmaydi.'] : ['', '', ''],
      ];
      return parts.map((x) => pick(lang, x)).join('').trim();
    },
    mid(C, tau, lang) {
      const n = (v) => tex(v, lang, 3);
      const m = mean(C.mae);
      const d = C.mse[0] - m;
      const flat = C.mae[1] - C.mae[0] > 1e-9;
      return pick(lang, [(Math.abs(d) < 1e-9 ? `Среднее и медиана совпали: числа расположены симметрично. ` : `Среднее ${d > 0 ? 'больше' : 'меньше'} медианы на $${n(Math.abs(d))}$: далёкие числа тянут MSE к себе. `) + (flat ? `У MAE дно плоское: любое число от $${n(C.mae[0])}$ до $${n(C.mae[1])}$ одинаково хорошо, медианой называют середину. ` : '') + `Выбирая потери, вы выбираете, на какой вопрос отвечает модель.`, (Math.abs(d) < 1e-9 ? `The mean and the median coincide: the numbers are placed symmetrically. ` : `The mean is ${d > 0 ? 'greater' : 'less'} than the median by $${n(Math.abs(d))}$: distant numbers pull MSE towards themselves. `) + (flat ? `MAE has a flat bottom: any number from $${n(C.mae[0])}$ to $${n(C.mae[1])}$ is equally good, the middle is called the median. ` : '') + `By choosing the loss you choose which question the model answers.`, (Math.abs(d) < 1e-9 ? `O‘rtacha va mediana ustma-ust: sonlar simmetrik joylashgan. ` : `O‘rtacha medianadan $${n(Math.abs(d))}$ ga ${d > 0 ? 'katta' : 'kichik'}: uzoqdagi sonlar MSE ni o‘ziga tortadi. `) + (flat ? `MAE tubi yassi: $${n(C.mae[0])}$ dan $${n(C.mae[1])}$ gacha istalgan son birdek yaxshi, mediana deb o‘rtasini aytishadi. ` : '') + `Yo‘qotishni tanlab, model qaysi savolga javob berishini tanlaysiz.`]);
    },
    val(V, lang) {
      const n = (v) => tex(v, lang, 3);
      const up = V.last.b > V.best.b * 1.02;
      return up ? pick(lang, [`Потери на проверке были наименьшими на шаге $${V.best.t}$: $${n(V.best.b)}$. Дальше на обучении они упали ещё с $${n(V.best.a)}$ до $${n(V.last.a)}$, а на проверке выросли до $${n(V.last.b)}$: модель запоминает шум. Поэтому останавливаются по проверке, а не когда обучающие потери дойдут до нуля.`, `The validation loss was the smallest at step $${V.best.t}$: $${n(V.best.b)}$. After that the training loss fell further from $${n(V.best.a)}$ to $${n(V.last.a)}$, while the validation loss grew to $${n(V.last.b)}$: the model memorizes noise. So one stops by the validation loss, not when the training loss reaches zero.`, `Tekshiruvdagi yo‘qotish $${V.best.t}$-qadamda eng kichik edi: $${n(V.best.b)}$. Keyin o‘qitishdagisi yana $${n(V.best.a)}$ dan $${n(V.last.a)}$ gacha tushdi, tekshiruvdagisi esa $${n(V.last.b)}$ gacha oshdi: model shovqinni yodlayapti. Shuning uchun o‘qitish yo‘qotishi nolga yetganda emas, tekshiruvga qarab to‘xtashadi.`])
        : pick(lang, [`Модель слишком простая, чтобы запомнить шум: потери на проверке к концу почти не выросли ($${n(V.last.b)}$ при лучшем $${n(V.best.b)}$). Но и на обучении они остановились на $${n(V.last.a)}$, а не на нуле. Увеличьте степень.`, `The model is too simple to memorize noise: by the end the validation loss has barely grown ($${n(V.last.b)}$ with the best $${n(V.best.b)}$). But the training loss also stopped at $${n(V.last.a)}$, not at zero. Increase the degree.`, `Model shovqinni yodlash uchun juda oddiy: oxirida tekshiruvdagi yo‘qotish deyarli oshmadi ($${n(V.last.b)}$, eng yaxshisi $${n(V.best.b)}$). Lekin o‘qitishda ham u nolda emas, $${n(V.last.a)}$ da to‘xtadi. Darajani oshiring.`]);
    },
  };
  /** Вкладка для задачи набора. */
  const TAB = { grow: 'val', reg: 'out', bin: 'curves', versus: 'sat', multi: 'curves', dist: 'curves', dice: 'rare', triplet: 'curves' };
  function tabOf(p) {
    if (p.kind === 'reg' && p.reg.loss === 'quantile') return 'mid';
    if (p.kind === 'bin' && ['wbce', 'focal'].includes(p.bin.loss)) return 'rare';
    if (p.kind === 'bin' && p.bin.loss === 'mse') return 'sat';
    return TAB[p.kind];
  }

  /* ------------------------------------ интерфейс ------------------------------------ */
  const live = [];
  function mount(host, lang) {
    const U = K.ui(lang, 'loss-lab', { tab: 'curves', fam: 'reg', onreg: ['mse', 'mae', 'huber'], oncls: ['bce', 'mse', 'focal'], xreg: 2, xcls: -3, kappa: 1, tau: 0.8, gamma: 2, last: 20, z0: -5, eta: 0.5, n: 100, share: 5, omega: 10, fg: 2, list: '1 2 3 4 20', deg: 9 });
    const { H, pref: P, save, rich, btn, seg, slide, table, stage, concl, t } = U;
    const n = U.txt;
    const tx = (v, d) => '$' + U.tex(v, d) + '$';
    const pic = (o) => MC.lossCurve.pic(Object.assign({ lang, side: false, nf: (v) => n(v, 3) }, o));
    const legend = (a) => H('p', { class: 'ls-legend' }, a.map(([c, s]) => H('span', null, H('i', { class: 'ls-key ' + c }), s)));
    const S = {
      curves(body) {
        const out = H('div', { 'aria-live': 'polite' });
        const tab = H('div');
        const ctl = H('div', { class: 'ls-ctl row' });
        const lg = H('div');
        const F = () => FAM[P.fam];
        const on = () => Object.keys(F()).filter((k) => P['on' + P.fam].includes(k));
        const xr = () => (P.fam === 'reg' ? [-4, 4] : [-6, 6]);
        const x = () => P['x' + P.fam];
        const cc = (k) => CC[Object.keys(F()).indexOf(k)];
        const setX = (v) => { P['x' + P.fam] = Math.round(v * 20) / 20; sx.set(x()); draw(); };
        const mk = (key) => (W, grab) => {
          const ks = on();
          const fs = ks.map((k) => ({ f: (v) => F()[k][key](v, P), cls: cc(k), jump: key === 'd' ? JUMP[k] : null }));
          if (!fs.length) fs.push({ f: () => 0, cls: 'none' });
          const s = pic({ W, H: Math.min(300, W * 0.6), fs, xr: xr(), yr: key === 'f' ? [-0.4, 6.4] : P.fam === 'reg' ? [-4.4, 4.4] : [-1.25, 0.35], alt: t(key === 'f' ? T.altC : T.altD), xl: P.fam === 'reg' ? 'e' : 'z', yl: key === 'f' ? 'L' : P.fam === 'reg' ? 'dL/de' : 'dL/dz', marks: ks.map((k) => ({ x: x(), y: F()[k][key](x(), P), cls: 'ls-mk ' + cc(k) })), vline: [{ x: x() }] });
          s.classList.add('drag');
          s.addEventListener('pointerdown', (ev) => { ev.preventDefault(); grab(s.lsBack(ev.clientX), 'start', ev); });
          return s;
        };
        const A = stage(mk('f'), setX);
        const B = stage(mk('d'), setX);
        let sx = null;
        function ui() {
          sx = slide(t(P.fam === 'reg' ? T.e : T.z), xr()[0], xr()[1], 0.05, x(), (v) => { P['x' + P.fam] = v; draw(); });
          const chk = Object.keys(F()).map((k) => MC.fig.check(F()[k].n, on().includes(k), (v) => { const a = P['on' + P.fam]; P['on' + P.fam] = v ? a.concat(k) : a.filter((q) => q !== k); draw(); }).el);
          const par = P.fam === 'reg' ? [slide(t(T.kappa), 0.1, 3, 0.1, P.kappa, (v) => { P.kappa = v; draw(); }).el, slide(t(T.tau), 0.05, 0.95, 0.05, P.tau, (v) => { P.tau = v; draw(); }).el] : [slide(t(T.gamma), 0, 5, 0.5, P.gamma, (v) => { P.gamma = v; draw(); }).el];
          ctl.replaceChildren(H('div', { class: 'ls-checks' }, chk), sx.el, ...par);
        }
        function draw() {
          save();
          lg.replaceChildren(legend(on().map((k) => [cc(k), F()[k].n])));
          tab.replaceChildren(table([t(T.fn), t(T.loss), t(T.sg), t(T.grow)], on().map((k) => { const g = F()[k].d(x(), P); return [F()[k].n, tx(F()[k].f(x(), P)), tx(g), word(g, lang)]; })));
          out.replaceChildren(concl(say.curves(P.fam, on(), x(), P, lang)));
          A.paint();
          B.paint();
        }
        body.append(seg(t(T.fam), [['reg', t(T.reg)], ['cls', t(T.cls)]], () => P.fam, (v) => { P.fam = v; ui(); draw(); }).el, ctl, lg, H('div', { class: 'ls-two' }, A.el, B.el), tab, out);
        ui();
        draw();
      },
      out(body) {
        const out = H('div', { 'aria-live': 'polite' });
        const tab = H('div');
        const NM = { mse: 'MSE', mae: 'MAE', huber: 'Huber' };
        const co = { mse: 'c0', mae: 'c1', huber: 'c2' };
        let O = null;
        const st = stage((W) => pic({ W, fs: Object.keys(NM).map((k) => ({ f: (x) => O.fits[k].w * x + O.fits[k].b, cls: co[k] })), xr: [0, 9], yr: [-13, 27], alt: t(T.lead.out), xl: 'x', yl: 'y', marks: O.xs.map((x, i) => ({ x, y: O.ys[i], r: i === 7 ? 6 : 4.5, cls: i === 7 ? 'ls-mk c3' : 'ls-mk ink' })) }));
        const sl = slide(t(T.last), -12, 26, 0.1, P.last, (v) => { P.last = v; draw(); });
        function draw() {
          save();
          O = outliers(P.last, P.kappa);
          tab.replaceChildren(table([t(T.fn), t(T.line), t(T.slopeC), t(T.loss)], Object.keys(NM).map((k) => { const f = O.fits[k]; return [NM[k], `$\\hat y=${U.tex(f.w, 3).replace(/^(-?)1$/, '$1')}x${f.b < 0 ? '' : '+'}${U.tex(f.b, 3)}$`, tx(f.w - O.base.w, 3), tx(lossOn(k, f, O.xs, O.ys, P.kappa), 3)]; })));
          out.replaceChildren(concl(say.out(O, lang)));
          st.paint();
        }
        body.append(H('div', { class: 'ls-ctl row' }, sl.el, slide(t(T.kappa), 0.1, 3, 0.1, P.kappa, (v) => { P.kappa = v; draw(); }).el, btn(t(T.fix), () => { P.last = OY[7]; sl.set(P.last); draw(); }, 'reset')), legend(Object.keys(NM).map((k) => [co[k], NM[k]])), st.el, tab, out);
        draw();
      },
      sat(body) {
        const out = H('div', { 'aria-live': 'polite' });
        const tab = H('div');
        let R0 = null;
        const at = (a, x) => { const i = Math.max(0, Math.min(a.length - 1, x)); const k = Math.min(a.length - 2, Math.floor(i)); return a[k] + (a[k + 1] - a[k]) * (i - k); };
        const st = stage((W) => pic({ W, fs: [{ f: (x) => at(R0.bce, x), cls: 'c0' }, { f: (x) => at(R0.mse, x), cls: 'c1' }], xr: [0, P.n], yr: [-0.04, 1.06], alt: t(T.lead.sat).replace(/\$[^$]*\$/g, ''), xl: t(T.stepAx), yl: t(T.a) }));
        function draw() {
          save();
          R0 = saturate(P.z0, P.eta, P.n);
          tab.replaceChildren(table([t(T.fn), t(T.sg) + ' $\\partial L/\\partial z$', t(T.to9), t(T.end)], [['BCE', 'bce'], ['MSE', 'mse']].map(([nm, k]) => [nm, tx(CLS[k].d(P.z0)), R0.at[k] == null ? t(T.never) : String(R0.at[k]), tx(R0[k][P.n])])));
          out.replaceChildren(concl(say.sat(P.z0, R0, lang)));
          st.paint();
        }
        body.append(H('div', { class: 'ls-ctl row' }, slide(t(T.z0), -8, 2, 0.5, P.z0, (v) => { P.z0 = v; draw(); }).el, slide(t(T.eta), 0.1, 3, 0.1, P.eta, (v) => { P.eta = v; draw(); }).el, seg(t(T.steps), [[30, '30'], [100, '100'], [400, '400'], [1000, '1000']], () => P.n, (v) => { P.n = v; draw(); }).el), legend([['c0', 'BCE'], ['c1', 'MSE']]), st.el, tab, out);
        draw();
      },
      rare(body) {
        const out = H('div', { 'aria-live': 'polite' });
        const tab = H('div');
        const fig = H('div', { class: 'ls-stage' });
        const NM = { bce: 'BCE', wbce: t(T.wb), focal: 'Focal' };
        const co = { bce: 'c0', wbce: 'c1', focal: 'c2' };
        let timer = 0;
        function draw() {
          save();
          const Q = rareRun(P.share / 100, P.omega, P.fg);
          const W = Math.min(720, fig.clientWidth || 560);
          const X = (x) => 16 + ((x + 2.6) / 6.6) * (W - 32);
          const svg = MC.svg('svg', { viewBox: `0 0 ${W} 170`, width: W, height: 170, class: 'em-plane ls-plane', role: 'img', 'aria-label': t(T.swarm) });
          const add = (tg, a, s) => { const e = MC.svg(tg, a); if (s) e.textContent = s; svg.append(e); };
          const r = rng(1);
          Q.D.forEach((q) => add('circle', { cx: X(q.x).toFixed(1), cy: ((q.y ? 26 : 86) + 44 * r()).toFixed(1), r: q.y ? 4 : 2.6, class: q.y ? 'ls-mk c3' : 'ls-mk ink dim' }));
          Object.keys(NM).forEach((k) => { const c = Q.r[k].cut; if (Number.isFinite(c) && c < 4 && c > -2.6) add('line', { x1: X(c), x2: X(c), y1: 14, y2: 140, class: 'curve ' + co[k] }); });
          [-2, -1, 0, 1, 2, 3, 4].forEach((v) => add('text', { x: X(v), y: 158, class: 'tk', 'text-anchor': 'middle' }, n(v)));
          fig.replaceChildren(svg);
          tab.replaceChildren(table([t(T.fn), t(T.acc), t(T.rec), t(T.prec), t(T.cut)], Object.keys(NM).map((k) => { const q = Q.r[k]; return [NM[k], '$' + pc(q.acc, lang) + '$', `$${q.tp}/${Q.k}$`, q.tp + q.fp ? `$${q.tp}/${q.tp + q.fp}$` : '$0/0$', tx(q.cut, 2)]; })));
          out.replaceChildren(concl(say.rare(Q, lang)));
        }
        const later = () => { root.clearTimeout(timer); timer = root.setTimeout(() => { if (fig.isConnected) draw(); }, 80); };
        body.append(H('div', { class: 'ls-ctl row' }, slide(t(T.share), 1, 50, 1, P.share, (v) => { P.share = v; later(); }).el, slide(t(T.om), 1, 30, 1, P.omega, (v) => { P.omega = v; later(); }).el, slide(t(T.gamma), 0, 5, 0.5, P.fg, (v) => { P.fg = v; later(); }).el), legend(Object.keys(NM).map((k) => [co[k], NM[k]])), fig, tab, out);
        draw();
      },
      mid(body) {
        const out = H('div', { 'aria-live': 'polite' });
        const tab = H('div');
        const inp = H('input', { type: 'text', class: 'tk-txt', value: P.list, inputmode: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': t(T.nums) });
        const F = { mse: 'c0', mae: 'c1', quantile: 'c2' };
        let a = [];
        const L = (k) => (c) => mean(a.map((y) => REG[k].f(c - y, P)));
        const st = stage((W) => {
          const [lo, hi] = [Math.min(...a), Math.max(...a)];
          const pad = Math.max(0.5, (hi - lo) * 0.12);
          const xr = [lo - pad, hi + pad];
          const C = centers(a, P.tau);
          // у каждой функции своя шкала: сравнивают места минимумов, а не высоты
          const top = Object.fromEntries(Object.keys(F).map((k) => [k, Math.max(L(k)(xr[0]), L(k)(xr[1]))]));
          const nm = (k) => (c) => (L(k)(c) - L(k)(mean(C[k]))) / (top[k] - L(k)(mean(C[k])));
          return pic({ W, fs: Object.keys(F).map((k) => ({ f: nm(k), cls: F[k] })), xr, yr: [-0.12, 1.05], alt: t(T.lead.mid).replace(/\$/g, ''), xl: 'c', nf: (v) => n(v, 2), marks: a.map((x) => ({ x, y: -0.07, r: 4, cls: 'ls-mk ink' })).concat(Object.keys(F).map((k) => ({ x: mean(C[k]), y: 0, r: 5.5, cls: 'ls-mk ' + F[k] }))) });
        });
        function draw() {
          save();
          const v = listOf(P.list);
          const ok = v.length >= 2 && v.length <= 20 && v.every((q) => Number.isFinite(q) && Math.abs(q) < 1e6) && Math.max(...v) > Math.min(...v);
          if (!ok) { out.replaceChildren(H('p', { class: 'tr-msg bad' }, t(T.badN))); return; }
          a = v;
          const C = centers(a, P.tau);
          const nm = { mse: ['MSE', t(T.mean)], mae: ['MAE', t(T.med)], quantile: ['Quantile', t(T.qn)] };
          tab.replaceChildren(table([t(T.fn), t(T.bestC), t(T.what), t(T.loss)], Object.keys(F).map((k) => [nm[k][0], C[k][1] - C[k][0] > 1e-9 ? `$${U.tex(C[k][0], 3)}\\ldots ${U.tex(C[k][1], 3)}$` : tx(C[k][0], 3), nm[k][1] + (k === 'quantile' ? ' τ = ' + n(P.tau) : ''), tx(L(k)(C[k][0]), 3)])));
          out.replaceChildren(concl(say.mid(C, P.tau, lang)));
          st.paint();
        }
        inp.addEventListener('input', () => { P.list = inp.value; draw(); });
        a = [1, 2, 3, 4, 20];
        body.append(H('div', { class: 'ls-ctl row' }, H('label', { class: 'tk-cf' }, H('span', { class: 'tr-label' }, t(T.nums)), inp), slide(t(T.tau), 0.05, 0.95, 0.05, P.tau, (v) => { P.tau = v; draw(); }).el), legend([['c0', 'MSE'], ['c1', 'MAE'], ['c2', 'Quantile']]), st.el, tab, out);
        draw();
      },
      val(body) {
        const out = H('div', { 'aria-live': 'polite' });
        const tab = H('div');
        let V = null;
        const lg = (q) => Math.log10(q + 1);
        const at = (key) => (x) => { const q = V.pts; let i = 0; while (i < q.length - 2 && lg(q[i + 1].t) < x) i++; const [u, v] = [q[i], q[i + 1]]; return u[key] + ((v[key] - u[key]) * (x - lg(u.t))) / (lg(v.t) - lg(u.t)); };
        const st = stage((W) => pic({ W, fs: [{ f: at('a'), cls: 'c0' }, { f: at('b'), cls: 'c1' }], xr: [0, lg(V.last.t)], alt: t(T.lead.val), xl: t(T.logt), yl: 'MSE', yr: [-0.03, Math.max(V.pts[0].a, V.pts[0].b, Math.min(V.last.b, 1.5)) * 1.1], vline: [{ x: lg(V.best.t), label: t(T.stop) }], marks: [{ x: lg(V.best.t), y: V.best.b, cls: 'ls-mk c1' }] }));
        function draw() {
          save();
          V = overfit(P.deg);
          tab.replaceChildren(table(['', t(T.stepAx), t(T.tr), t(T.va)], [[t(T.start), V.pts[0]], [t(T.best), V.best], [t(T.fin), V.last]].map(([nm, q]) => [nm, tx(q.t), tx(q.a, 3), tx(q.b, 3)])));
          out.replaceChildren(concl(say.val(V, lang)));
          st.paint();
        }
        body.append(H('div', { class: 'ls-ctl row' }, seg(t(T.deg), [3, 5, 7, 9, 11].map((d) => [d, String(d)]), () => P.deg, (v) => { P.deg = v; draw(); }).el), legend([['c0', t(T.tr)], ['c1', t(T.va)]]), st.el, tab, out);
        draw();
      },
    };
    const T0 = U.tabs(Object.keys(T.tabs).map((k) => [k, t(T.tabs[k])]), t(T.tabsL), (k, body) => { body.append(H('p', { class: 'ls-lead' }, rich(t(T.lead[k])))); S[k](body); });
    host.replaceChildren(H('div', { class: 'rl ls-lab' }, T0.bar, T0.body));
    T0.go(P.tab);
    live.push({ open(p) { const k = tabOf(p); if (k === 'curves') P.fam = p.kind === 'reg' ? 'reg' : 'cls'; if (k === 'mid') P.tau = p.reg.tau; if (k === 'sat') { const z = p.kind === 'versus' ? p.versus.z : null; if (z != null) P.z0 = Math.max(-8, Math.min(2, Math.round((p.versus.y ? z : -z) * 2) / 2)); } T0.go(k); } });
  }
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('ls-test')) return null;
    const b = MC.ui.button(pick((ctx && ctx.lang) || MC.lang, T.link), { small: true, icon: 'links', onclick: () => {
      autoMount();
      live.forEach((q) => q.open(p));
      doc.getElementById('ls-test').scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }
  function autoMount() {
    const host = doc && doc.getElementById('ls-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, MC.lang || 'ru');
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);
  MC.lossLab = { REG, CLS, OX, OY, fit, lossOn, outliers, saturate, rareData, rareRun, centers, listOf, overfit, tabOf, say, T, mount, cardLink };
})(typeof window !== 'undefined' ? window : globalThis);
