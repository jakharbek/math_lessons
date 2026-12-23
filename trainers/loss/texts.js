/* =====================================================================================
 * Тренажёр «Функции потерь»: условие задачи, памятка, смысл шага из чисел задачи, таблица итога и названия — на трёх языках.
 * Подключается после steptext.js, до losstr.js. Строка таблицы — тройка [ru, en, uz]; TeX — только в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.loss;
  const T0 = MC.lossTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const { J, trainable, LIM } = E;
  const { S, split } = T0;
  const ix = (lang) => Math.max(0, LG.indexOf(lang));
  const m$ = (s) => '$' + s + '$';

  /* ------------------------------------ названия ------------------------------------ */
  const KIND = split({
    grow: ['Куда растёт loss', 'Which way the loss grows', 'Loss qaysi tomonga o‘sadi'],
    reg: ['Потери регрессии', 'Regression losses', 'Regressiya yo‘qotishlari'],
    bin: ['Один нейрон: BCE и другие', 'One neuron: BCE and others', 'Bitta neyron: BCE va boshqalar'],
    versus: ['MSE против BCE', 'MSE against BCE', 'MSE va BCE bahsi'],
    multi: ['Softmax и перекрёстная энтропия', 'Softmax and cross-entropy', 'Softmax va kross-entropiya'],
    dist: ['Энтропия и KL', 'Entropy and KL', 'Entropiya va KL'],
    dice: ['Dice для сегментации', 'Dice for segmentation', 'Segmentatsiya uchun Dice'],
    triplet: ['Тройки с отступом', 'Triplets with a margin', 'Chegarali uchliklar'],
  });
  const KDESC = split({
    grow: ['Разностное отношение, градиент, сторона роста — «+» или «−» — и шаг, который сам идёт против неё.', 'The difference quotient, the gradient, the growth side — “+” or “−” — and the step that goes against it by itself.', 'Ayirmali nisbat, gradiyent, o‘sish tomoni — «+» yoki «−» — va unga qarshi o‘zi yuradigan qadam.'],
    reg: ['MSE, MAE, Huber, log-cosh и квантильные потери: чей голос громче — всех точек или выброса.', 'MSE, MAE, Huber, log-cosh and the quantile loss: whose voice is louder — of all points or of the outlier.', 'MSE, MAE, Huber, log-cosh va kvantil yo‘qotish: kimning ovozi balandroq — barcha nuqtalarnikimi yoki chetdagi nuqtanikimi.'],
    bin: ['Один и тот же нейрон учится на BCE, MSE, взвешенной BCE, focal, сглаженном ответе или hinge.', 'The same neuron learns with BCE, MSE, weighted BCE, focal, a smoothed target or hinge.', 'Bitta neyron BCE, MSE, vaznli BCE, focal, silliqlangan javob yoki hinge bilan o‘qiydi.'],
    versus: ['Почему уверенная ошибка почти не учит с MSE и сильно учит с BCE: два обратных хода рядом.', 'Why a confident mistake teaches almost nothing with MSE and a lot with BCE: two backward passes side by side.', 'Nega ishonchli xato MSE bilan deyarli o‘rgatmaydi, BCE bilan esa kuchli o‘rgatadi: ikki teskari yo‘l yonma-yon.'],
    multi: ['Несколько классов: softmax, потери верного класса, сглаживание меток и веса классов.', 'Several classes: softmax, the loss of the right class, label smoothing and class weights.', 'Bir nechta sinf: softmax, to‘g‘ri sinf yo‘qotishi, belgilarni silliqlash va sinf vaznlari.'],
    dist: ['Из чего состоит перекрёстная энтропия: неизбежная часть и та, которую убирает обучение.', 'What cross-entropy consists of: the unavoidable part and the one that training removes.', 'Kross-entropiya nimadan iborat: muqarrar qism va o‘qitish yo‘qotadigan qism.'],
    dice: ['Потери сразу на всё изображение: доля совпадения областей, которую не обмануть большим фоном.', 'One loss for the whole image: the share of coincidence that a large background cannot cheat.', 'Butun tasvirga bitta yo‘qotish: katta fon alday olmaydigan mos kelish ulushi.'],
    triplet: ['Якорь тянется к своему и отталкивается от чужого, пока не появится отступ.', 'The anchor is pulled to the same one and pushed from the other until there is a margin.', 'Langar o‘zinikiga tortiladi va begonadan itariladi — chegara paydo bo‘lguncha.'],
  });
  const LTITLE = split({
    mse: ['квадрат ошибки (MSE)', 'squared error (MSE)', 'xato kvadrati (MSE)'], mae: ['модуль ошибки (MAE)', 'absolute error (MAE)', 'xato moduli (MAE)'],
    huber: ['Huber', 'Huber', 'Huber'], logcosh: ['log-cosh', 'log-cosh', 'log-cosh'], quantile: ['квантильные', 'quantile', 'kvantil'],
    bce: ['бинарная перекрёстная энтропия (BCE)', 'binary cross-entropy (BCE)', 'binar kross-entropiya (BCE)'], wbce: ['BCE с весом класса', 'BCE with a class weight', 'sinf vaznli BCE'],
    focal: ['focal', 'focal', 'focal'], smooth: ['BCE со сглаженным ответом', 'BCE with a smoothed target', 'silliqlangan javobli BCE'], hinge: ['hinge', 'hinge', 'hinge'],
  });
  const AGAIN = [' — после шага ', ' — after step ', ' — qadamdan keyin: '];
  const NSTEP = [', шаг ', ', step ', ', qadam '];
  const BACK = /^(quotient|grad|delta|gwb|gwc|gis|gdist|gvec|upd)$/;
  const T3 = {};
  LG.forEach((l, i) => { T3[l] = (type, n) => S[type][0][i] + (!n ? '' : BACK.test(type) ? NSTEP[i] + (n + 1) : AGAIN[i] + n); });
  const INTRO = { ru: {}, en: {}, uz: {} };
  const HINT = { ru: {}, en: {}, uz: {} };
  Object.keys(S).forEach((k) => LG.forEach((l, i) => { INTRO[l]['ls.' + k] = S[k][1][i]; HINT[l]['ls.' + k] = S[k][2][i]; }));

  /* ------------------------------------ условие ------------------------------------ */
  const nt = (v, l) => MC.lossTrainer._pure.ntex(v, l, 6);
  const mat = (rows, l) => R`\begin{pmatrix}` + rows.map((r) => r.map((x) => nt(x, l)).join(' & ')).join(R` \\ `) + R`\end{pmatrix}`;
  const sep = (l) => (l === 'en' ? R`,\ ` : R`;\ `);
  const vec = (r, l) => '(' + r.map((x) => nt(x, l)).join(sep(l)) + ')';
  const list = (r, l) => (r.length === 1 ? nt(r[0], l) : vec(r, l));
  const quote = (w, l) => (l === 'en' ? '“' + w + '”' : '«' + w + '»');
  const signed = (v, l) => (v < 0 ? ' - ' : ' + ') + nt(Math.abs(v), l);
  /** Функция формата grow с числами задачи: L(w) = 2(w − 1)² + 3. */
  function growTex(s, l) {
    const part = (j) => {
      const w = s.f === 'quad2' ? 'w_{' + (j + 1) + '}' : s.f === 'well' ? 'w^{2}' : 'w';
      const k = s.a[j] === 1 ? '' : nt(s.a[j], l);
      if (!s.c[j]) return k + w + '^{2}';
      return k + '(' + w + signed(-s.c[j], l) + ')^{2}';
    };
    return 'L(' + (s.f === 'quad2' ? 'w_1' + sep(l) + 'w_2' : 'w') + ') = ' + s.a.map((_, j) => part(j)).join(' + ') + (s.d ? signed(s.d, l) : '');
  }
  /** Формула потерь одного примера — для условия, шпаргалки и лаборатории. */
  const PT = {
    mse: R`\ell(e) = e^{2}`, mae: R`\ell(e) = |e|`, huber: R`\ell(e) = \begin{cases}\tfrac12 e^{2}, & |e| \le \kappa\\ \kappa\left(|e| - \tfrac{\kappa}{2}\right), & |e| > \kappa\end{cases}`,
    logcosh: R`\ell(e) = \ln\cosh e`, quantile: R`\ell(e) = \begin{cases}-\tau e, & e < 0\\ (1 - \tau)e, & e > 0\end{cases}`,
  };
  const BT = {
    bce: R`L = -y\ln a - (1 - y)\ln(1 - a)`, bmse: R`L = (a - y)^{2}`, wbce: R`L = -\omega\,y\ln a - (1 - y)\ln(1 - a)`,
    focal: R`L = -\alpha(1 - p_t)^{\gamma}\ln p_t`, smooth: R`L = -t\ln a - (1 - t)\ln(1 - a)`, hinge: R`L = \max(0,\ 1 - (2y - 1)z)`,
  };
  const steps = (n, l) => [['Выполните прямой и обратный проход и назовите сторону роста потерь.', 'Do the forward and the backward pass and name the growth side of the loss.', 'To‘g‘ri va teskari o‘tishni bajaring va yo‘qotishning o‘sish tomonini ayting.'],
    ['Выполните один шаг обучения и посчитайте новые потери.', 'Do one training step and compute the new loss.', 'Bitta o‘qitish qadamini bajaring va yangi yo‘qotishni hisoblang.'],
    ['Выполните два шага обучения и проследите за потерями.', 'Do two training steps and follow the loss.', 'Ikkita o‘qitish qadamini bajaring va yo‘qotishni kuzating.']][n][ix(l)];
  const X = split({
    eta: ['Темп обучения', 'Learning rate', 'O‘qitish tezligi'], start: ['Текущий вес', 'Current weight', 'Joriy og‘irlik'], starts: ['Текущие веса', 'Current weights', 'Joriy og‘irliklar'],
    trial: ['Пробный сдвиг', 'Trial shift', 'Sinov siljishi'], pts: ['Точки', 'Points', 'Nuqtalar'], model: ['Модель', 'Model', 'Model'], loss: ['Потери', 'Loss', 'Yo‘qotish'],
    inp: ['Входы', 'Inputs', 'Kirishlar'], inp1: ['Вход', 'Input', 'Kirish'], w: ['Параметры', 'Parameters', 'Parametrlar'], right: ['Верный ответ', 'Right answer', 'To‘g‘ri javob'], cls: ['верный класс', 'right class', 'to‘g‘ri sinf'],
    yes: ['да', 'yes', 'ha'], no: ['нет', 'no', 'yo‘q'], ln: ['Логарифм — натуральный.', 'The logarithm is natural.', 'Logarifm — natural.'],
    versusT: ['Сделайте два обратных хода — от MSE и от BCE — и сравните сигналы, которые дойдут до весов.', 'Do two backward passes — from MSE and from BCE — and compare the signals that reach the weights.', 'Ikki teskari yo‘lni bajaring — MSE dan va BCE dan — va og‘irliklargacha yetadigan signallarni solishtiring.'],
    versusN: ['Нейрон с сигмоидой, оценка', 'A neuron with a sigmoid, the score', 'Sigmoidali neyron, baho'],
    distT: ['Найдите энтропию данных, перекрёстную энтропию, расхождение KL и KL в обратную сторону.', 'Find the entropy of the data, the cross-entropy, the KL divergence and KL the other way round.', 'Ma’lumot entropiyasini, kross-entropiyani, KL farqini va teskari KL ni toping.'],
    data: ['Данные', 'Data', 'Ma’lumot'], mdl: ['модель', 'model', 'model'], order: ['Исходы по порядку', 'The outcomes in order', 'Natijalar tartib bilan'],
    px: ['Признаки пикселей', 'Pixel features', 'Piksellar belgilari'], mask: ['Маска', 'Mask', 'Niqob'], maskN: [R`$y_i = 1$ — пиксель объекта, $0$ — фон.`, R`$y_i = 1$ is a pixel of the object, $0$ is the background.`, R`$y_i = 1$ — obyekt pikseli, $0$ — fon.`],
    anc: ['Якорь', 'Anchor', 'Langar'], pos: ['свой', 'the same', 'o‘ziniki'], neg: ['чужой', 'the other', 'begona'], margin: ['Отступ', 'Margin', 'Chegara'],
    Dnote: [R`$D$ — квадрат расстояния.`, R`$D$ is the squared distance.`, R`$D$ — masofa kvadrati.`], coef: ['Коэффициенты', 'Coefficients', 'Koeffitsiyentlar'], om: ['Веса классов', 'Class weights', 'Sinflar vaznlari'],
    eps: ['Сглаживание', 'Smoothing', 'Silliqlash'], params: ['Параметры потерь', 'Parameters of the loss', 'Yo‘qotish parametrlari'], hn: [R`Ответ «да» кодируют $+1$, «нет» — $-1$.`, R`The answer “yes” is encoded as $+1$, “no” as $-1$.`, R`«Ha» javobi $+1$, «yo‘q» — $-1$ bilan yoziladi.`],
  });
  function statement(p, lang) {
    const L = X[lang] || X.ru;
    const s = p[p.kind];
    const l = lang;
    const etaT = s.eta ? L.eta + ' ' + m$(R`\eta = ` + nt(s.eta, l)) + '.' : null;
    const j$ = (a) => a.map(m$).join(', ');
    if (p.kind === 'grow') {
      const two = s.f === 'quad2';
      return {
        formula: growTex(s, l), short: E.archShort(p), task: steps(s.steps, l),
        extra: [(two ? L.starts : L.start) + ': ' + (two ? j$(s.w.map((v, j) => 'w_{' + (j + 1) + '} = ' + nt(v, l))) : m$('w = ' + nt(s.w[0], l))) + '. ' + (two ? '' : L.trial + ' ' + m$('h = ' + nt(s.h, l)) + '. ') + etaT],
      };
    }
    if (p.kind === 'reg') {
      const pr = [s.kappa ? R`\kappa = ` + nt(s.kappa, l) : '', s.tau ? R`\tau = ` + nt(s.tau, l) : ''].filter(Boolean);
      return {
        formula: R`\hat y_i = w x_i + b,\quad e_i = \hat y_i - y_i,\quad L = ` + (s.x.length > 1 ? R`\tfrac1{` + s.x.length + R`}\textstyle\sum_i` : '') + R`\ell(e_i)`, short: E.LNAME[s.loss] + ' · m = ' + s.x.length, task: steps(s.steps, l),
        extra: [L.loss + ' — ' + LTITLE[l][s.loss] + ': ' + m$(PT[s.loss]) + (pr.length ? ', ' + j$(pr) : '') + '.', L.pts + ' ' + m$('(x' + sep(l) + 'y)') + ': ' + s.x.map((x, i) => m$('(' + nt(x, l) + sep(l) + nt(s.y[i], l) + ')')).join(', ') + '.', L.w + ': ' + j$(['w = ' + nt(s.w, l), 'b = ' + nt(s.b, l)]) + '. ' + etaT],
      };
    }
    if (p.kind === 'bin') {
      const n = s.x.length;
      const ij = (b, j) => (n === 1 ? b : b + '_{' + (j + 1) + '}');
      const pr = [s.omega ? R`\omega = ` + nt(s.omega, l) : '', s.alpha ? R`\alpha = ` + nt(s.alpha, l) : '', s.gamma ? R`\gamma = ` + nt(s.gamma, l) : '', s.eps ? R`\varepsilon = ` + nt(s.eps, l) : ''].filter(Boolean);
      return {
        formula: 'z = ' + (n === 1 ? 'wx + b' : 'w_1x_1 + w_2x_2 + b') + (s.loss === 'hinge' ? '' : R`,\quad a = \sigma(z)`), short: E.archShort(p), task: steps(s.steps, l),
        extra: [L.loss + ' — ' + LTITLE[l][s.loss] + ': ' + m$(BT[s.loss === 'mse' ? 'bmse' : s.loss]) + (s.loss === 'smooth' ? ', ' + m$(R`t = y(1 - \varepsilon) + \tfrac{\varepsilon}{2}`) : '') + (pr.length ? ', ' + j$(pr) : '') + '.' + (s.loss === 'hinge' ? ' ' + L.hn : ''), (n > 1 ? L.inp : L.inp1) + ': ' + j$(s.x.map((v, j) => ij('x', j) + ' = ' + nt(v, l))) + '. ' + L.w + ': ' + j$(s.w.map((v, j) => ij('w', j) + ' = ' + nt(v, l)).concat('b = ' + nt(s.b, l))) + '.', L.right + ': ' + m$('y = ' + s.y) + ' (' + (s.y ? L.yes : L.no) + '). ' + etaT],
      };
    }
    if (p.kind === 'versus') {
      return { formula: R`a = \sigma(z),\quad L_{\mathrm{MSE}} = (a - y)^{2},\quad L_{\mathrm{BCE}} = ` + (s.y ? R`-\ln a` : R`-\ln(1 - a)`), short: E.archShort(p), task: L.versusT, extra: [L.versusN + ' ' + m$('z = ' + nt(s.z, l)) + '. ' + L.right + ': ' + m$('y = ' + s.y) + ' (' + (s.y ? L.yes : L.no) + ').', etaT] };
    }
    if (p.kind === 'multi') {
      const y = s.classes ? quote(s.classes[s.y - 1], l) + ' (' + s.y + ')' : String(s.y);
      return {
        formula: (s.x.length > 1 ? 'z = xW + b' : 'z_c = xw_{1c} + b_c') + R`,\quad p = \mathrm{softmax}(z),\quad L = ` + (s.eps ? R`-\textstyle\sum_c t_c\ln p_c` : s.omega ? R`-\omega_y\ln p_y` : R`-\ln p_y`), short: E.archShort(p), task: steps(s.steps, l),
        extra: [(s.x.length > 1 ? L.inp : L.inp1) + ': ' + m$('x = ' + list(s.x, l)) + '. ' + L.w + ': ' + m$('W = ' + mat(s.W, l)) + ', ' + m$('b = ' + vec(s.b, l)) + '.', s.classes ? L.order + ': ' + s.classes.join(', ') + '.' : null, L.right + ' — ' + L.cls + ' ' + y + '. ' + etaT, s.eps ? L.eps + ' ' + m$(R`\varepsilon = ` + nt(s.eps, l)) + ': ' + m$(R`t_c = (1 - \varepsilon)[c = y] + \tfrac{\varepsilon}{` + s.b.length + '}') + '.' : null, s.omega ? L.om + ': ' + m$(R`\omega = ` + vec(s.omega, l)) + '.' : null].filter(Boolean),
      };
    }
    if (p.kind === 'dist') {
      return { formula: R`\mathrm{CE}(p, q) = H(p) + \mathrm{KL}(p\,\|\,q)`, short: E.archShort(p), task: L.distT, extra: [L.data + ': ' + m$('p = ' + vec(s.p, l)) + ', ' + L.mdl + ': ' + m$('q = ' + vec(s.q, l)) + '.', s.labels ? L.order + ': ' + s.labels.join(', ') + '.' : null, L.ln].filter(Boolean) };
    }
    if (p.kind === 'dice') {
      return { formula: R`p_i = \sigma(wx_i + b),\quad L = 1 - \frac{2\sum_i p_iy_i + \varepsilon}{\sum_i p_i + \sum_i y_i + \varepsilon}`, short: E.archShort(p), task: steps(s.steps, l), extra: [L.px + ': ' + m$('x = ' + vec(s.x, l)) + '. ' + L.mask + ': ' + m$('y = ' + vec(s.y, l)) + '. ' + L.maskN, L.w + ': ' + j$(['w = ' + nt(s.w, l), 'b = ' + nt(s.b, l), R`\varepsilon = ` + nt(s.eps, l)]) + '. ' + etaT] };
    }
    const nm = (i) => (s.labels ? ' ' + quote(s.labels[i], l) : '');
    return { formula: R`L = \max\bigl(0,\ D(a, p) - D(a, n) + m\bigr)`, short: E.archShort(p), task: steps(s.steps, l), extra: [L.anc + nm(0) + ': ' + m$('a = ' + vec(s.a, l)) + ', ' + L.pos + nm(1) + ': ' + m$('p = ' + vec(s.p, l)) + ', ' + L.neg + nm(2) + ': ' + m$('n = ' + vec(s.n, l)) + '.', L.margin + ' ' + m$('m = ' + nt(s.m, l)) + '. ' + L.Dnote + ' ' + etaT] };
  }

  /* ------------------------------------ памятка ------------------------------------ */
  const H3 = (t, items) => ({ t, items });
  const BACKH = [R`Назад: сигнал $\delta$, затем $\partial L/\partial w = \delta x$ и $\partial L/\partial b = \delta$. Плюс — потери растут вправо, минус — влево.`, R`Back: the signal $\delta$, then $\partial L/\partial w = \delta x$ and $\partial L/\partial b = \delta$. Plus — the loss grows to the right, minus — to the left.`, R`Orqaga: $\delta$ signal, keyin $\partial L/\partial w = \delta x$ va $\partial L/\partial b = \delta$. Plyus — yo‘qotish o‘ngga, minus — chapga o‘sadi.`];
  const HOW = {
    grow: H3(['Куда растёт loss и куда идёт вес', 'Which way the loss grows and the weight goes', 'Loss qayerga o‘sadi, og‘irlik qayerga yuradi'], [
      ['Посчитайте потери в текущей точке.', 'Compute the loss at the current point.', 'Joriy nuqtada yo‘qotishni hisoblang.'],
      [R`Спросите: что будет, если вес чуть увеличить? Плюс у $\partial L/\partial w$ — станет хуже справа, минус — хуже слева.`, R`Ask: what happens if the weight increases a little? A plus of $\partial L/\partial w$ — worse on the right, a minus — worse on the left.`, R`So‘rang: og‘irlik biroz oshirilsa nima bo‘ladi? $\partial L/\partial w$ plyus bo‘lsa — o‘ngda, minus bo‘lsa — chapda yomonroq.`],
      [R`Шаг: $w_{\text{нов}} = w + (-\eta\,\partial L/\partial w)$. Сдвиг всегда направлен против роста потерь.`, R`The step: $w_{\text{new}} = w + (-\eta\,\partial L/\partial w)$. The shift always points against the growth of the loss.`, R`Qadam: $w_{\text{yangi}} = w + (-\eta\,\partial L/\partial w)$. Siljish doim yo‘qotish o‘sishiga qarshi yo‘nalgan.`],
      ['Проверьте потери в новой точке: слишком большой шаг может перелететь минимум.', 'Check the loss at the new point: a step that is too large may fly over the minimum.', 'Yangi nuqtada yo‘qotishni tekshiring: juda katta qadam minimumdan oshib ketishi mumkin.']]),
    reg: H3(['Как потери регрессии слышат точки', 'How regression losses hear the points', 'Regressiya yo‘qotishlari nuqtalarni qanday eshitadi'], [
      [R`Предсказания $\hat y_i = wx_i + b$ и ошибки $e_i = \hat y_i - y_i$.`, R`The predictions $\hat y_i = wx_i + b$ and the errors $e_i = \hat y_i - y_i$.`, R`Bashoratlar $\hat y_i = wx_i + b$ va xatolar $e_i = \hat y_i - y_i$.`],
      ['Штраф каждой точки по формуле, затем среднее.', 'The penalty of every point by the formula, then the mean.', 'Har bir nuqta jarimasi formula bo‘yicha, keyin o‘rtacha.'],
      [R`Сигнал точки $\delta_i = \ell'(e_i)/m$: у MSE он растёт вместе с ошибкой, у MAE — только знак.`, R`The signal of a point $\delta_i = \ell'(e_i)/m$: with MSE it grows with the error, with MAE only the sign matters.`, R`Nuqta signali $\delta_i = \ell'(e_i)/m$: MSE da xato bilan o‘sadi, MAE da faqat ishora.`],
      [R`$\partial L/\partial w = \sum\delta_ix_i$, $\partial L/\partial b = \sum\delta_i$. Плюс — потери растут вправо, минус — влево.`, R`$\partial L/\partial w = \sum\delta_ix_i$, $\partial L/\partial b = \sum\delta_i$. Plus — the loss grows to the right, minus — to the left.`, R`$\partial L/\partial w = \sum\delta_ix_i$, $\partial L/\partial b = \sum\delta_i$. Plyus — yo‘qotish o‘ngga, minus — chapga o‘sadi.`]]),
    bin: H3(['Нейрон и его потери', 'A neuron and its loss', 'Neyron va uning yo‘qotishi'], [
      [R`Оценка $z = \sum w_jx_j + b$, вероятность $a = \sigma(z)$.`, R`The score $z = \sum w_jx_j + b$, the probability $a = \sigma(z)$.`, R`Baho $z = \sum w_jx_j + b$, ehtimollik $a = \sigma(z)$.`],
      ['Потери — по формуле из условия: важна вероятность верного ответа.', 'The loss by the formula of the statement: the probability of the right answer matters.', 'Yo‘qotish — shartdagi formula bo‘yicha: to‘g‘ri javob ehtimolligi muhim.'],
      [R`Для BCE $\partial L/\partial z = a - y$. У остальных умножьте производную по $a$ на $a(1 - a)$.`, R`For BCE $\partial L/\partial z = a - y$. For the others multiply the derivative with respect to $a$ by $a(1 - a)$.`, R`BCE uchun $\partial L/\partial z = a - y$. Qolganlarida $a$ bo‘yicha hosilani $a(1 - a)$ ga ko‘paytiring.`], BACKH]),
    hinge: H3(['Потери hinge', 'The hinge loss', 'Hinge yo‘qotishi'], [
      [R`Оценка $z = \sum w_jx_j + b$. Вероятность не нужна.`, R`The score $z = \sum w_jx_j + b$. No probability is needed.`, R`Baho $z = \sum w_jx_j + b$. Ehtimollik kerak emas.`],
      [R`$m = 1 - tz$, где $t = \pm1$ — ответ. Потери — $\max(0, m)$.`, R`$m = 1 - tz$, where $t = \pm1$ is the answer. The loss is $\max(0, m)$.`, R`$m = 1 - tz$, bu yerda $t = \pm1$ — javob. Yo‘qotish — $\max(0, m)$.`],
      ['Отступ есть — сигнал ноль, пример больше не учит. Нет — сигнал постоянный.', 'With the margin the signal is zero and the example teaches no more. Without it the signal is constant.', 'Chegara bor — signal nol, misol boshqa o‘rgatmaydi. Yo‘q — signal o‘zgarmas.'], BACKH]),
    versus: H3(['Одна ошибка, два сигнала', 'One mistake, two signals', 'Bitta xato, ikki signal'], [
      [R`Вероятность $a = \sigma(z)$ и её наклон $a(1 - a)$.`, R`The probability $a = \sigma(z)$ and its slope $a(1 - a)$.`, R`Ehtimollik $a = \sigma(z)$ va uning qiyaligi $a(1 - a)$.`],
      [R`MSE: $\partial L/\partial z = 2(a - y)\,a(1 - a)$ — наклон остаётся множителем.`, R`MSE: $\partial L/\partial z = 2(a - y)\,a(1 - a)$ — the slope stays as a factor.`, R`MSE: $\partial L/\partial z = 2(a - y)\,a(1 - a)$ — qiyalik ko‘paytuvchi bo‘lib qoladi.`],
      [R`BCE: $\partial L/\partial z = a - y$ — наклон сократился.`, R`BCE: $\partial L/\partial z = a - y$ — the slope has cancelled.`, R`BCE: $\partial L/\partial z = a - y$ — qiyalik qisqargan.`],
      ['Знаки у них одинаковые: оба правы, но говорят с разной громкостью.', 'Their signs are the same: both are right but speak with different loudness.', 'Ishoralari bir xil: ikkalasi ham haq, lekin turli balandlikda gapiradi.']]),
    multi: H3(['Softmax и перекрёстная энтропия', 'Softmax and cross-entropy', 'Softmax va kross-entropiya'], [
      [R`Оценки $z_c$, экспоненты, деление на их сумму.`, R`The scores $z_c$, the exponentials, the division by their sum.`, R`Baholar $z_c$, eksponentalar, ularning yig‘indisiga bo‘lish.`],
      ['Потери — минус логарифм вероятности верного класса.', 'The loss is minus the logarithm of the probability of the right class.', 'Yo‘qotish — to‘g‘ri sinf ehtimolligi logarifmining minusi.'],
      [R`Назад: $\delta_c = p_c - t_c$, сумма сигналов — ноль.`, R`Back: $\delta_c = p_c - t_c$, the signals add up to zero.`, R`Orqaga: $\delta_c = p_c - t_c$, signallar yig‘indisi — nol.`],
      [R`$\partial L/\partial w_{ic} = \delta_cx_i$, $\partial L/\partial b_c = \delta_c$.`, R`$\partial L/\partial w_{ic} = \delta_cx_i$, $\partial L/\partial b_c = \delta_c$.`, R`$\partial L/\partial w_{ic} = \delta_cx_i$, $\partial L/\partial b_c = \delta_c$.`]]),
    dist: H3(['Из чего состоит перекрёстная энтропия', 'What cross-entropy consists of', 'Kross-entropiya nimadan iborat'], [
      [R`Энтропия $H(p) = -\sum p_c\ln p_c$ — неизбежная часть.`, R`The entropy $H(p) = -\sum p_c\ln p_c$ is the unavoidable part.`, R`Entropiya $H(p) = -\sum p_c\ln p_c$ — muqarrar qism.`],
      [R`Перекрёстная энтропия $-\sum p_c\ln q_c$ — удивление модели.`, R`The cross-entropy $-\sum p_c\ln q_c$ is the surprise of the model.`, R`Kross-entropiya $-\sum p_c\ln q_c$ — modelning hayrati.`],
      [R`Их разность — KL: она равна нулю только при $q = p$.`, R`Their difference is KL: it is zero only when $q = p$.`, R`Ularning ayirmasi — KL: u faqat $q = p$ da nol.`]]),
    dice: H3(['Потери Dice', 'The Dice loss', 'Dice yo‘qotishi'], [
      ['Вероятность каждого пикселя.', 'The probability of every pixel.', 'Har bir piksel ehtimolligi.'],
      [R`$I$ — сумма вероятностей на объекте, $S$ — сумма всех вероятностей и всех $y_i$.`, R`$I$ is the sum of the probabilities on the object, $S$ is the sum of all probabilities and all $y_i$.`, R`$I$ — obyektdagi ehtimolliklar yig‘indisi, $S$ — barcha ehtimolliklar va barcha $y_i$ yig‘indisi.`],
      [R`Назад: $\partial L/\partial I$, $\partial L/\partial S$, затем пиксели через $p_i(1 - p_i)$.`, R`Back: $\partial L/\partial I$, $\partial L/\partial S$, then the pixels through $p_i(1 - p_i)$.`, R`Orqaga: $\partial L/\partial I$, $\partial L/\partial S$, keyin piksellar $p_i(1 - p_i)$ orqali.`],
      ['Вес один на все пиксели: вклады складываются.', 'The weight is shared by all pixels: the contributions add up.', 'Og‘irlik barcha piksellarga bitta: hissalar qo‘shiladi.']]),
    triplet: H3(['Потери тройки', 'The triplet loss', 'Uchlik yo‘qotishi'], [
      [R`Разности $u = a - p$, $v = a - n$ и квадраты расстояний.`, R`The differences $u = a - p$, $v = a - n$ and the squared distances.`, R`$u = a - p$, $v = a - n$ ayirmalar va masofalar kvadratlari.`],
      [R`$t = D_p - D_n + m$: если меньше нуля, тройка молчит.`, R`$t = D_p - D_n + m$: if it is below zero, the triplet is silent.`, R`$t = D_p - D_n + m$: noldan kichik bo‘lsa, uchlik jim.`],
      [R`Градиенты: $a$ — $2u - 2v$, $p$ — $-2u$, $n$ — $2v$.`, R`The gradients: $a$ — $2u - 2v$, $p$ — $-2u$, $n$ — $2v$.`, R`Gradiyentlar: $a$ — $2u - 2v$, $p$ — $-2u$, $n$ — $2v$.`]]),
  };
  const HL = ['Урок', 'Lesson', 'Dars'];
  function howto(p, lang) {
    const i = ix(lang);
    const h = HOW[p.kind === 'bin' && p.bin.loss === 'hinge' ? 'hinge' : p.kind];
    const les = p.kind === 'grow' ? '6.1' : '8.3';
    return { title: h.t[i], items: h.items.map((x) => x[i]), lesson: les, anchor: null, link: HL[i] + ' ' + les };
  }

  /* ------------------------------------ смысл шага ------------------------------------ */
  const side3 = { right: ['вправо, в «+»', 'to the right, towards “+”', 'o‘ngga, «+» tomonga'], left: ['влево, в «−»', 'to the left, towards “−”', 'chapga, «−» tomonga'] };
  const EX = split({
    value: [(v) => 'Потери ' + v + '. Само это число ещё не говорит, куда двигать вес: нужен наклон.', (v) => 'The loss is ' + v + '. This number alone does not tell where to move the weight: the slope is needed.', (v) => 'Yo‘qotish ' + v + '. Bu sonning o‘zi og‘irlikni qayerga siljitishni aytmaydi: qiyalik kerak.'],
    quotient: [(k, h, up) => 'При ' + h + ' потери ' + (up ? 'выросли' : 'упали') + ', а их скорость ' + k + '. Знак скорости относится к увеличению веса, в какую бы сторону вы ни сдвигали его для пробы.', (k, h, up) => 'With ' + h + ' the loss ' + (up ? 'grew' : 'fell') + ', and its rate is ' + k + '. The sign of the rate refers to increasing the weight, whichever way you moved it for the trial.', (k, h, up) => h + ' da yo‘qotish ' + (up ? 'oshdi' : 'kamaydi') + ', tezligi esa ' + k + '. Tezlik ishorasi og‘irlikni oshirishga tegishli — sinov uchun qaysi tomonga siljitsangiz ham.'],
    side: [(g, to, back) => 'Градиент ' + g + ': loss растёт ' + to + '. Шаг пойдёт ' + back + '.', (g, to, back) => 'The gradient is ' + g + ': the loss grows ' + to + '. The step will go ' + back + '.', (g, to, back) => 'Gradiyent ' + g + ': loss ' + to + ' o‘sadi. Qadam ' + back + ' boradi.'],
    flat: [(g) => 'Градиент ' + g + ': здесь ровно, и шаг оставит вес на месте.', (g) => 'The gradient is ' + g + ': it is flat here and the step leaves the weight where it is.', (g) => 'Gradiyent ' + g + ': bu yerda tekis, qadam og‘irlikni joyida qoldiradi.'],
    near: [(q) => ' С разностным отношением ' + q + ' он почти совпал.', (q) => ' It almost equals the difference quotient ' + q + '.', (q) => ' U ayirmali nisbat ' + q + ' bilan deyarli bir xil.'],
    upd: [(d, to) => 'Вес сдвинулся на ' + d + ' — ' + to + ', против роста потерь. Знак сдвига получился сам: условие «если градиент минус» проверять не пришлось.', (d, to) => 'The weight moved by ' + d + ' — ' + to + ', against the growth of the loss. The sign of the shift came out by itself: no condition “if the gradient is negative” was checked.', (d, to) => 'Og‘irlik ' + d + ' ga siljidi — ' + to + ', yo‘qotish o‘sishiga qarshi. Siljish ishorasi o‘zi chiqdi: «agar gradiyent manfiy bo‘lsa» shartini tekshirish kerak bo‘lmadi.'],
    upd0: [() => 'Градиент нулевой, поэтому вес не изменился.', () => 'The gradient is zero, so the weight did not change.', () => 'Gradiyent nol, shuning uchun og‘irlik o‘zgarmadi.'],
    change: [(d, q, ok, close) => (ok ? 'Потери изменились на ' + d + ', обещано было ' + q + (close ? '. Шаг достаточно мал, и оценка почти точна.' : '. Наклон по пути меняется, поэтому числа не совпали, но направление верное.') : 'Наклон обещал ' + q + ', а вышло ' + d + ': потери выросли. Градиент указал верную сторону, но шаг перелетел минимум — уменьшите ' + m$(R`\eta`) + '.'), (d, q, ok, close) => (ok ? 'The loss changed by ' + d + ', the promise was ' + q + (close ? '. The step is small enough and the estimate is almost exact.' : '. The slope changes along the way, so the numbers differ, but the direction is right.') : 'The slope promised ' + q + ' but the result is ' + d + ': the loss grew. The gradient showed the right side, but the step flew over the minimum — use a smaller ' + m$(R`\eta`) + '.'), (d, q, ok, close) => (ok ? 'Yo‘qotish ' + d + ' ga o‘zgardi, va’da esa ' + q + ' edi' + (close ? '. Qadam yetarlicha kichik va baho deyarli aniq.' : '. Yo‘lda qiyalik o‘zgaradi, shuning uchun sonlar mos kelmadi, lekin yo‘nalish to‘g‘ri.') : 'Qiyalik ' + q + ' va’da qildi, natija esa ' + d + ': yo‘qotish oshdi. Gradiyent to‘g‘ri tomonni ko‘rsatdi, lekin qadam minimumdan oshib ketdi — ' + m$(R`\eta`) + ' ni kichraytiring.')],
    err: [(i, e, up) => 'Самая большая ошибка — у точки ' + i + ': ' + e + ', предсказание ' + (up ? 'выше' : 'ниже') + ' верного. Насколько громко она прозвучит, решит функция потерь.', (i, e, up) => 'The largest error is at point ' + i + ': ' + e + ', the prediction is ' + (up ? 'above' : 'below') + ' the true value. How loud it sounds is decided by the loss.', (i, e, up) => 'Eng katta xato ' + i + '-nuqtada: ' + e + ', bashorat haqiqiysidan ' + (up ? 'yuqori' : 'past') + '. Uning ovozi qanchalik baland bo‘lishini yo‘qotish funksiyasi hal qiladi.'],
    zeroE: [() => 'Все предсказания точны: учиться здесь нечему.', () => 'All predictions are exact: there is nothing to learn here.', () => 'Barcha bashoratlar aniq: bu yerda o‘rganadigan narsa yo‘q.'],
    loss: [(x, d) => 'Потери ' + x + '.' + (d === null ? '' : d < -1e-12 ? ' Меньше, чем до шага: веса сдвинулись в нужную сторону.' : d > 1e-12 ? R` Больше, чем до шага: шаг $\eta$ слишком велик.` : ' Не изменились: сигнала нет, веса остались на месте.'), (x, d) => 'The loss is ' + x + '.' + (d === null ? '' : d < -1e-12 ? ' Smaller than before the step: the weights moved the right way.' : d > 1e-12 ? R` Larger than before the step: the step $\eta$ is too big.` : ' It did not change: there is no signal and the weights stayed where they were.'), (x, d) => 'Yo‘qotish ' + x + '.' + (d === null ? '' : d < -1e-12 ? ' Qadamdan oldingidan kichik: og‘irliklar kerakli tomonga siljidi.' : d > 1e-12 ? R` Qadamdan oldingidan katta: $\eta$ qadam juda katta.` : ' O‘zgarmadi: signal yo‘q, og‘irliklar joyida qoldi.')],
    share: [(i, a) => ' Точка ' + i + ' даёт ' + a + ' всей суммы.', (i, a) => ' Point ' + i + ' gives ' + a + ' of the whole sum.', (i, a) => ' ' + i + '-nuqta butun yig‘indining ' + a + ' ini beradi.'],
    floor: [(v) => ' Наименьшее возможное значение здесь не ноль, а ' + v + ': полная уверенность тоже штрафуется.', (v) => ' The smallest possible value here is not zero but ' + v + ': full certainty is punished too.', (v) => ' Bu yerda eng kichik mumkin qiymat nol emas, ' + v + ': to‘liq ishonch ham jazolanadi.'],
    zeroL: [() => ' Ноль — запас достигнут: этот пример больше не учит.', () => ' Zero — the margin is reached: this example teaches no more.', () => ' Nol — zaxiraga yetildi: bu misol boshqa o‘rgatmaydi.'],
    dreg: [(l, i, a) => ({ mse: 'Сигнал MSE растёт вместе с ошибкой: точка ' + i + ' даёт ' + a + ' общей громкости.', mae: 'Все точки говорят одинаково громко: у MAE сигнал — только знак. Поэтому выброс не перетягивает модель на себя.', huber: 'Близкие точки говорят как в MSE, далёкие — не громче ' + m$(R`\kappa`) + '.', logcosh: 'Гиперболический тангенс не даёт сигналу вырасти больше единицы — выброс слышно, но он не кричит.', quantile: 'Знак задаёт сторону, а ' + m$(R`\tau`) + ' — цену: недооценка и переоценка звучат по-разному.' }[l]), (l, i, a) => ({ mse: 'The MSE signal grows with the error: point ' + i + ' gives ' + a + ' of the total loudness.', mae: 'All points speak equally loudly: with MAE the signal is only the sign. That is why an outlier does not pull the model over.', huber: 'Near points speak as in MSE, far ones no louder than ' + m$(R`\kappa`) + '.', logcosh: 'The hyperbolic tangent keeps the signal below one — an outlier is heard but does not shout.', quantile: 'The sign sets the side and ' + m$(R`\tau`) + ' the price: too low and too high sound different.' }[l]), (l, i, a) => ({ mse: 'MSE signali xato bilan birga o‘sadi: ' + i + '-nuqta umumiy ovozning ' + a + ' ini beradi.', mae: 'Barcha nuqtalar bir xil baland gapiradi: MAE da signal — faqat ishora. Shuning uchun chetdagi nuqta modelni o‘ziga tortib ketmaydi.', huber: 'Yaqin nuqtalar MSE dagidek gapiradi, uzoqlari ' + m$(R`\kappa`) + ' dan baland emas.', logcosh: 'Giperbolik tangens signalni birdan oshirmaydi — chetdagi nuqta eshitiladi, lekin baqirmaydi.', quantile: 'Ishora tomonni, ' + m$(R`\tau`) + ' esa narxni belgilaydi: kam va ortiqcha baholash turlicha eshitiladi.' }[l])],
    prob: [(a, y, ok) => 'Верному ответу модель дала ' + a + (ok ? ': она на верной стороне.' : ': пока она ошибается.'), (a, y, ok) => 'The model gave the right answer ' + a + (ok ? ': it is on the right side.' : ': so far it is wrong.'), (a, y, ok) => 'Model to‘g‘ri javobga ' + a + ' berdi' + (ok ? ': u to‘g‘ri tomonda.' : ': hozircha xato qilyapti.')],
    dbin: [(l, d, x) => ({ bce: 'Сигнал ' + d + '. Чем увереннее ошибка, тем он ближе к единице по модулю: насыщенная сигмоида его не гасит.', mse: 'Сигнал ' + d + '. У BCE на этом же примере было бы ' + x + ': наклон сигмоиды ослабил сигнал MSE.', wbce: 'Сигнал ' + d + '. Без веса класса он был бы ' + x + '.', focal: 'Сигнал ' + d + ', у обычной BCE — ' + x + '. Чем легче пример, тем сильнее он приглушён.', smooth: 'Сигнал ' + d + '. Без сглаживания он был бы ' + x + '.', hinge: Number(x) ? 'Отступ ещё не достигнут, и сигнал ' + d + ' не зависит от размера ошибки.' : 'Отступ достигнут: сигнал нулевой.' }[l]), (l, d, x) => ({ bce: 'The signal is ' + d + '. The more confident the mistake, the closer it is to one in absolute value: a saturated sigmoid does not damp it.', mse: 'The signal is ' + d + '. With BCE it would be ' + x + ' on the same example: the slope of the sigmoid weakened the MSE signal.', wbce: 'The signal is ' + d + '. Without the class weight it would be ' + x + '.', focal: 'The signal is ' + d + ', with ordinary BCE it is ' + x + '. The easier the example, the more it is damped.', smooth: 'The signal is ' + d + '. Without smoothing it would be ' + x + '.', hinge: Number(x) ? 'The margin is not reached yet, and the signal ' + d + ' does not depend on the size of the mistake.' : 'The margin is reached: the signal is zero.' }[l]), (l, d, x) => ({ bce: 'Signal ' + d + '. Xato qancha ishonchli bo‘lsa, moduli birga shuncha yaqin: to‘yingan sigmoida uni so‘ndirmaydi.', mse: 'Signal ' + d + '. Shu misolda BCE da ' + x + ' bo‘lardi: sigmoida qiyaligi MSE signalini zaiflashtirdi.', wbce: 'Signal ' + d + '. Sinf vaznisiz u ' + x + ' bo‘lardi.', focal: 'Signal ' + d + ', oddiy BCE da — ' + x + '. Misol qancha oson bo‘lsa, shuncha kuchli so‘ndiriladi.', smooth: 'Signal ' + d + '. Silliqlashsiz u ' + x + ' bo‘lardi.', hinge: Number(x) ? 'Chegaraga hali yetilmagan, ' + d + ' signal xato kattaligiga bog‘liq emas.' : 'Chegaraga yetildi: signal nol.' }[l])],
    neuron: [(a, s) => 'Вероятность ' + a + ', а наклон сигмоиды ' + s + ' при наибольшем возможном 0,25. Чем он меньше, тем слабее будет сигнал MSE.', (a, s) => 'The probability is ' + a + ', and the slope of the sigmoid is ' + s + ' while the largest possible is 0.25. The smaller it is, the weaker the MSE signal will be.', (a, s) => 'Ehtimollik ' + a + ', sigmoida qiyaligi esa ' + s + ', eng kattasi 0,25. U qancha kichik bo‘lsa, MSE signali shuncha zaif bo‘ladi.'],
    both: [(m, b) => 'MSE оценила ответ в ' + m + ', BCE — в ' + b + '. Сами по себе эти числа сравнивать нельзя: у них разные шкалы. Обучением движут их производные.', (m, b) => 'MSE valued the answer at ' + m + ', BCE at ' + b + '. These numbers cannot be compared by themselves: the scales differ. Training is driven by their derivatives.', (m, b) => 'MSE javobni ' + m + ', BCE ' + b + ' deb baholadi. Bu sonlarni o‘zaro solishtirib bo‘lmaydi: shkalalari turlicha. O‘qitishni ularning hosilalari harakatlantiradi.'],
    bya: [(m, b) => 'У MSE производная ' + m + ' — по модулю она никогда не больше двух. У BCE — ' + b + ', и она растёт без предела, когда верный ответ получает почти нулевую вероятность.', (m, b) => 'The MSE derivative is ' + m + ' — its absolute value never exceeds two. For BCE it is ' + b + ', and it grows without a limit when the right answer gets almost zero probability.', (m, b) => 'MSE hosilasi ' + m + ' — moduli hech qachon ikkidan oshmaydi. BCE niki — ' + b + ', to‘g‘ri javob deyarli nol ehtimollik olganda u cheksiz o‘sadi.'],
    byz: [(m, b) => 'Дошло ' + m + ' от MSE и ' + b + ' от BCE. Знак один и тот же: обе функции потерь тянут оценку в одну сторону.', (m, b) => m + ' arrived from MSE and ' + b + ' from BCE. The sign is the same: both losses pull the score the same way.', (m, b) => 'MSE dan ' + m + ', BCE dan ' + b + ' yetib keldi. Ishora bir xil: ikkala yo‘qotish ham bahoni bir tomonga tortadi.'],
    compare: [(r, big) => (big ? 'Сигнал BCE сильнее в ' + r + ' раза: примерно во столько раз больше шагов понадобилось бы MSE, чтобы сдвинуться так же.' : 'Сигнал BCE сильнее в ' + r + ' раза. Нейрон не насыщен, поэтому разница невелика.'), (r, big) => (big ? 'The BCE signal is ' + r + ' times stronger: MSE would need about that many times more steps to move as far.' : 'The BCE signal is ' + r + ' times stronger. The neuron is not saturated, so the difference is small.'), (r, big) => (big ? 'BCE signali ' + r + ' marta kuchli: shuncha siljish uchun MSE ga taxminan shuncha marta ko‘p qadam kerak bo‘lardi.' : 'BCE signali ' + r + ' marta kuchli. Neyron to‘yinmagan, shuning uchun farq katta emas.')],
    soft: [(a, ok) => 'Верному классу досталось ' + a + (ok ? ' — больше, чем остальным.' : ', и это не самая большая вероятность: есть чему учиться.'), (a, ok) => 'The right class got ' + a + (ok ? ' — more than the others.' : ', and it is not the largest probability: there is something to learn.'), (a, ok) => 'To‘g‘ri sinfga ' + a + ' tegdi' + (ok ? ' — boshqalardan ko‘p.' : ', bu eng katta ehtimollik emas: o‘rganadigan narsa bor.')],
    dsoft: [(n, w) => 'Сигналы ' + n + ' в сумме дают ноль: сколько отнимают у неверных классов, столько добавляют верному.' + (w ? ' Вес класса усилил их все.' : ''), (n, w) => 'The signals ' + n + ' add up to zero: what is taken from the wrong classes is given to the right one.' + (w ? ' The class weight amplified all of them.' : ''), (n, w) => n + ' signallar yig‘indisi nol: noto‘g‘ri sinflardan qancha olinsa, to‘g‘risiga shuncha qo‘shiladi.' + (w ? ' Sinf vazni hammasini kuchaytirdi.' : '')],
    cross: [(c, h) => 'Модель удивляется на ' + c + ', а меньше ' + h + ' не получится ни у кого.', (c, h) => 'The model is surprised by ' + c + ', and nobody can do better than ' + h + '.', (c, h) => 'Model ' + c + ' ga hayratlanadi, hech kim ' + h + ' dan kam qila olmaydi.'],
    kl: [(k, a) => 'Лишнее — ' + k + ', это ' + a + ' перекрёстной энтропии. Энтропия данных от модели не зависит, поэтому уменьшать перекрёстную энтропию и уменьшать KL — одно и то же.', (k, a) => 'The extra part is ' + k + ', ' + a + ' of the cross-entropy. The entropy of the data does not depend on the model, so reducing the cross-entropy and reducing KL is the same.', (k, a) => 'Ortiqchasi — ' + k + ', bu kross-entropiyaning ' + a + ' i. Ma’lumot entropiyasi modelga bog‘liq emas, shuning uchun kross-entropiyani va KL ni kamaytirish — bir narsa.'],
    reverse: [(r, k) => 'В обратную сторону вышло ' + r + ', а в прямую — ' + k + ': KL не симметрично, это не расстояние.', (r, k) => 'The other way it is ' + r + ' and the direct one is ' + k + ': KL is not symmetric, it is not a distance.', (r, k) => 'Teskari tomonga ' + r + ', to‘g‘ri tomonga ' + k + ' chiqdi: KL simmetrik emas, bu masofa emas.'],
    overlap: [(a) => 'На объект попало ' + a + ' всей предсказанной вероятности.', (a) => 'The object got ' + a + ' of all the predicted probability.', (a) => 'Butun bashorat ehtimolligining ' + a + ' i obyektga tushdi.'],
    ddice: [() => 'У пикселей объекта сигнал отрицательный — их поднимут, у фона положительный — опустят. Каждый сигнал зависит от всех пикселей сразу: потери одни на изображение.', () => 'The signal of object pixels is negative — they will be raised, of the background — positive, they will be lowered. Every signal depends on all pixels at once: there is one loss per image.', () => 'Obyekt piksellarida signal manfiy — ular ko‘tariladi, fonda musbat — tushiriladi. Har bir signal barcha piksellarga birdan bog‘liq: yo‘qotish butun tasvirga bitta.'],
    dist: [(ok) => (ok ? 'Свой уже ближе чужого. Осталось проверить, хватает ли запаса.' : 'Чужой пока ближе своего: якорь стоит не на месте.'), (ok) => (ok ? 'The same one is already closer than the other. It remains to check whether the margin is enough.' : 'The other one is still closer than the same: the anchor is in the wrong place.'), (ok) => (ok ? 'O‘ziniki begonadan allaqachon yaqin. Zaxira yetishini tekshirish qoldi.' : 'Begona hali o‘zinikidan yaqin: langar o‘z joyida emas.')],
    gdist: [(on) => (on ? 'Тройка работает: сблизить со своим и отдалить от чужого одинаково важно.' : 'Тройка молчит: отступ уже есть, все градиенты нулевые.'), (on) => (on ? 'The triplet works: getting closer to the same and farther from the other matter equally.' : 'The triplet is silent: the margin is there, all gradients are zero.'), (on) => (on ? 'Uchlik ishlaydi: o‘zinikiga yaqinlashish va begonadan uzoqlashish bir xil muhim.' : 'Uchlik jim: chegara allaqachon bor, barcha gradiyentlar nol.')],
  });
  const pct = (x, l) => Math.round(100 * x) + (l === 'uz' ? ' %' : l === 'en' ? '%' : ' %');
  function explain(p, st, lang, K) {
    const L = EX[lang] || EX.ru;
    const i3 = ix(lang);
    const type = st.type.replace('ls.', '');
    const s = p[p.kind];
    const it = E.runOf(p, st.t);
    const M = it[st.t];
    const g = M.g;
    const v = (x, q = 4) => m$(K.ntex(x, lang, q));
    const dl = st.t ? g.L - it[st.t - 1].g.L : null;
    const sideMsg = (id) => {
      const d = M.bar[id];
      const w = E.sideOf(d);
      if (w === 'flat') return L.flat(v(d));
      return L.side(v(d), side3[w][i3], side3[w === 'right' ? 'left' : 'right'][i3]);
    };
    const par = M.nodes.find((x) => x.kind === 'param');
    if (type === 'value') return st.t ? L.loss(v(g.L, 5), dl) : L.value(v(g.L, 5));
    if (type === 'quotient') return L.quotient(v(g.k, 5), m$('h = ' + K.ntex(s.h, lang, 6)), g.Lh > g.L);
    if (type === 'grad') return sideMsg(par.id) + (g.k != null ? L.near(v(g.k, 5)) : '');
    if (type === 'gwb' || type === 'gwc' || type === 'gvec') return sideMsg(par.id);
    if (type === 'upd') {
      const b = -s.eta * M.bar[par.id];
      return b ? L.upd(v(b), side3[b > 0 ? 'right' : 'left'][i3]) : L.upd0();
    }
    if (type === 'change') {
      const P = it[st.t - 1];
      const q = -s.eta * E.seq(P.nodes.filter((x) => x.kind === 'param').map((x) => P.bar[x.id] ** 2));
      return L.change(v(dl), v(q), dl <= 0, Math.abs(dl - q) <= 0.12 * Math.abs(q));
    }
    if (type === 'err') {
      const I = J(s.x.length);
      const k = I.reduce((a, b) => (Math.abs(g['e' + b]) > Math.abs(g['e' + a]) ? b : a));
      return g['e' + k] ? L.err(k, v(g['e' + k]), g['e' + k] > 0) : L.zeroE();
    }
    if (type === 'loss') {
      let r = L.loss(v(g.L, 5), dl);
      if (p.kind === 'reg' && s.x.length > 1 && dl === null) {
        const I = J(s.x.length);
        const sum = E.seq(I.map((i) => g['L' + i]));
        const k = I.reduce((a, b) => (g['L' + b] > g['L' + a] ? b : a));
        if (sum > 0) r += L.share(k, pct(g['L' + k] / sum, lang));
      }
      const ent = (a) => -E.seq(a.map((t) => (t > 0 ? t * Math.log(t) : 0)));
      if (dl === null && s.eps && p.kind === 'bin') r += L.floor(v(ent([g.t, 1 - g.t])));
      if (dl === null && s.eps && p.kind === 'multi') r += L.floor(v(ent(J(s.b.length).map((c) => g['t' + c]))));
      if (M.on === false) r += L.zeroL();
      return r;
    }
    if (type === 'delta') {
      if (p.kind === 'reg') {
        const I = J(s.x.length);
        const sum = E.seq(I.map((i) => Math.abs(M.bar['yh' + i])));
        const k = I.reduce((a, b) => (Math.abs(M.bar['yh' + b]) > Math.abs(M.bar['yh' + a]) ? b : a));
        return s.loss === 'mse' && s.x.length === 1 ? '' : L.dreg(s.loss, k, pct(sum ? Math.abs(M.bar['yh' + k]) / sum : 0, lang));
      }
      if (p.kind === 'bin') return L.dbin(s.loss, v(M.bar.z), s.loss === 'hinge' ? (M.on ? 1 : 0) : v(g.a - s.y));
      if (p.kind === 'multi') return L.dsoft(m$('(' + J(s.b.length).map((c) => K.ntex(M.bar['z' + c], lang, 4)).join(sep(lang)) + ')'), !!s.omega && s.omega[s.y - 1] > 1);
      return L.ddice();
    }
    if (type === 'prob') { const a = s.y ? g.a : 1 - g.a; return L.prob(v(a), s.y, a > 0.5); }
    if (type === 'neuron') return L.neuron(v(g.a), v(g.s));
    if (type === 'both') return L.both(v(g.Lm), v(g.Lb));
    if (type === 'bya') return L.bya(v(g.gam), v(g.gab));
    if (type === 'byz') return L.byz(v(g.gzm), v(g.gzb));
    if (type === 'compare') return L.compare(v(g.r, 1), g.r > 10);
    if (type === 'softmax') return L.soft(v(g['p' + s.y]), J(s.b.length).every((c) => g['p' + c] <= g['p' + s.y]));
    if (type === 'cross') return L.cross(v(g.C), v(g.H));
    if (type === 'kl') return L.kl(v(g.K), pct(g.K / g.C, lang));
    if (type === 'reverse') return L.reverse(v(g.R), v(g.K));
    if (type === 'overlap') return L.overlap(pct(g.I / (g.S - E.seq(s.y)), lang));
    if (type === 'dist') return L.dist(g.Dp < g.Dn);
    if (type === 'gdist') return L.gdist(M.on);
    return S[type] && S[type][3] ? S[type][3][i3] : '';
  }

  /* ------------------------------------ итог ------------------------------------ */
  const SUM = split({
    loss: ['потери', 'loss', 'yo‘qotish'], right: ['верный ответ', 'right answer', 'to‘g‘ri javob'], what: ['величина', 'quantity', 'kattalik'], val: ['значение', 'value', 'qiymat'], par: ['параметры', 'parameters', 'parametrlar'], dist: ['расстояния', 'distances', 'masofalar'],
  });
  function summary(p, lang, K) {
    const ok = (p.st && p.st.ok) || {};
    const done = (k) => ok[k] === 1 || ok[k] === 2;
    const L = SUM[lang] || SUM.ru;
    const s = p[p.kind];
    const v = (x, d = 4) => K.ntex(x, lang, d);
    const lst = (a) => (a.length === 1 ? v(a[0]) : '(' + a.map((x) => v(x)).join(sep(lang)) + ')');
    if (!trainable(p.kind)) {
      const M = E.modelOf(p);
      const ids = p.kind === 'versus' ? [['a', 'pr_0'], ['gzm', 'gz_0'], ['gzb', 'gz_0'], ['r', 'cp_0']] : [['H', 'en_0'], ['C', 'ce_0'], ['K', 'kl_0'], ['R', 'kr_0']];
      return { head: [L.what, L.val], rows: ids.filter((q) => done(q[1])).map(([id]) => [m$(M.X(id)), m$(v(M.g[id]))]) };
    }
    const rows = [];
    const mid = {
      grow: (M) => lst(M.nodes.filter((x) => x.kind === 'param').map((x) => x.v)), reg: (M) => lst([M.g.w, M.g.b]), dice: (M) => lst([M.g.w, M.g.b]),
      bin: (M) => (M.g.a == null ? v(M.g.z) : v(s.y ? M.g.a : 1 - M.g.a)), multi: (M) => v(M.g['p' + s.y]), triplet: (M) => lst([M.g.Dp, M.g.Dn]),
    }[p.kind];
    for (let n = 0; n <= s.steps + LIM.more; n++) {
      if (!done('ls_' + n)) continue;
      const M = E.runOf(p, n)[n];
      rows.push([m$(String(n)), m$(mid(M)), m$(v(M.g.L, 5))]);
    }
    const h = { grow: L.par + ' ' + m$('w'), reg: L.par + ' ' + m$('(w' + sep(lang) + 'b)'), dice: L.par + ' ' + m$('(w' + sep(lang) + 'b)'), bin: s.loss === 'hinge' ? m$('z') : L.right, multi: L.right + ' ' + m$('p_y'), triplet: L.dist + ' ' + m$('(D_p' + sep(lang) + 'D_n)') }[p.kind];
    return { head: [m$('n'), h, L.loss + ' ' + m$('L')], rows };
  }
  const MORE = [
    (n) => (n === 0 ? 'По условию — один прямой и обратный проход.' : 'По условию — ' + (n === 1 ? '1 шаг обучения.' : n + ' шага обучения.')) + R` Хотите дальше — создайте следующий шаг: обновление $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial\theta})$ и новые потери.`,
    (n) => (n === 0 ? 'The problem asks for one forward and backward pass.' : 'The problem asks for ' + (n === 1 ? '1 training step.' : n + ' training steps.')) + R` Want more — create the next step: the update $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial\theta})$ and the new loss.`,
    (n) => (n === 0 ? 'Shart bo‘yicha — bitta to‘g‘ri va teskari o‘tish.' : 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami.') + R` Davom etmoqchi bo‘lsangiz, keyingi qadamni yarating: $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial\theta})$ yangilash va yangi yo‘qotish.`,
  ];
  const moreNote = (p, lang) => MORE[ix(lang)](p[p.kind].steps);

  const STR = split({
    title: ['Функции потерь', 'Loss functions', 'Yo‘qotish funksiyalari'],
    summary: ['Тренажёр: функции потерь вручную — куда растёт loss и куда идёт вес, MSE, MAE, Huber, BCE, focal, softmax с перекрёстной энтропией, KL, Dice и тройки; задачи от ИИ и встроенный набор.', 'Practice page: loss functions by hand — which way the loss grows and the weight goes, MSE, MAE, Huber, BCE, focal, softmax with cross-entropy, KL, Dice and triplets; problems from the AI and a built-in set.', 'Mashq: yo‘qotish funksiyalari qo‘lda — loss qayerga o‘sadi va og‘irlik qayerga yuradi, MSE, MAE, Huber, BCE, focal, kross-entropiyali softmax, KL, Dice va uchliklar; AI masalalari va tayyor to‘plam.'],
    levels: [
      [{ name: 'Простой', desc: 'Один вес и круглые числа: сторона роста, один шаг, MSE и BCE.' }, { name: 'Средний', desc: 'Несколько точек, выброс, веса классов, Huber, энтропия, один-два шага.' }, { name: 'Сложный', desc: 'Focal, сглаживание, чаша с двумя минимумами, softmax с весами, Dice и тройки.' }],
      [{ name: 'Easy', desc: 'One weight and round numbers: the growth side, one step, MSE and BCE.' }, { name: 'Medium', desc: 'Several points, an outlier, class weights, Huber, entropy, one or two steps.' }, { name: 'Hard', desc: 'Focal, smoothing, a bowl with two minima, softmax with weights, Dice and triplets.' }],
      [{ name: 'Oson', desc: 'Bitta og‘irlik va yumaloq sonlar: o‘sish tomoni, bitta qadam, MSE va BCE.' }, { name: 'O‘rta', desc: 'Bir nechta nuqta, chetdagi nuqta, sinf vaznlari, Huber, entropiya, bir-ikki qadam.' }, { name: 'Qiyin', desc: 'Focal, silliqlash, ikki minimumli kosa, vaznli softmax, Dice va uchliklar.' }],
    ],
    modesHint: [
      { guided: 'каждое звено цепочки отдельно: отступы, штрафы точек, производные по вероятности', free: 'только главное: потери, сигнал, градиенты, сторона роста и новые веса' },
      { guided: 'every link of the chain separately: distances, penalties of the points, derivatives with respect to the probability', free: 'only the main things: the loss, the signal, the gradients, the growth side and the new weights' },
      { guided: 'zanjirning har bir bo‘g‘ini alohida: masofalar, nuqtalar jarimalari, ehtimollik bo‘yicha hosilalar', free: 'faqat asosiysi: yo‘qotish, signal, gradiyentlar, o‘sish tomoni va yangi og‘irliklar' },
    ],
  });
  LG.forEach((l) => { STR[l].kinds = KIND[l]; STR[l].kindsDesc = KDESC[l]; STR[l].ls = { t: T3[l] }; });

  Object.assign(T0, {
    HOW, KIND, KDESC, LTITLE, PT, BT, statement, howto, explain, summary, moreNote, growTex, ix, mat, vec, sep, quote,
    tables: { STR, INTRO, HINT, WRONG: T0.WRONG, NUDGE: T0.NUDGE, FHELP: T0.FHELP, CAT_OF: T0.CAT_OF, CAT_TEXT: T0.CAT_TEXT },
  });
})(typeof window !== 'undefined' ? window : globalThis);
