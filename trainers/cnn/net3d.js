/* =====================================================================================
 * Тренажёр «Свёрточная сеть» — 3D-модель сети (MC.cnn3D): слои стопками карт в пространстве, облёт камерой,
 * приближение и раскрытие до отдельного произведения. Числа — из движка плагина (MC.nnArch.cnn.runOf) и только
 * для решённых шагов ленты (как у плоского рисунка MC.cnnViews): нерешённое — «?».
 *
 * Чистая часть (работает в Node, её проверяет cnntrainer.test.js):
 *   model(p, t, phase, known, lang)  — слои и их срезы (карты каналов и фильтров, ядра, вектор, матрица) с клетками
 *                                      {id, q, v, show}; id и q — те же, что у MC.cnnViews (related, inspect).
 *   layout(M, spread, det, vert)     — места срезов в пространстве: карты — плоскости x-y лицом к зрителю, слои идут
 *                                      вдоль x (vert — на узком экране — сверху вниз), каналы — стопкой в глубину;
 *                                      spread[слой] 0…1 — стопка → карты рядом; ядра K и веса W висят над стрелками.
 *   chain(p, q)                      — путь клетки: назад до входа (рецептивное поле) и вперёд до потерь, по уровням.
 *   detail(p, t, phase, q, lang, known) — разбор вычисления клетки: ряды сеток и знаков (окно ⊙ ядро = произведения,
 *                                      Σ + b = z, φ …), у каждой клетки — источник в сети; res — результат шага
 *                                      (виден, только когда шаг решён); terms — произведения для уровня «множитель».
 *   passStages(p, t, phase, lang)    — «Проход по слоям»: шаги анимации (клетки и лучи каждого шага, пояснение).
 *   overview(p, lang)                — формы тензоров, число параметров, рецептивное поле.
 *   camera: eyeOf, projector, fit    — перспектива: цель, рыскание, тангаж, расстояние.
 *
 * mount(p, ctx) — блок карточки задачи (details.cn-3d): сцена SVG (тянуть — вращать, колесо или два пальца —
 * приближать, Shift + тянуть / правая кнопка — сдвигать; двойной щелчок по слою — раскрыть; щелчок по клетке — путь),
 * уровни «сеть → слой → клетка → вычисление → множитель» с хлебными крошками и Esc, «Во весь экран», панель разбора
 * (формула клетки из MC.cnnViews.inspect, формы слоёв, статистика карты), «Проход по слоям» на MC.anim.timeline.
 * Настройки — mc:cnn-3d {open, numbers, links, spread}.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const A = () => MC.nnArch.cnn;
  const V = () => MC.cnnViews;
  const coreOf = () => (MC.cnnTrainer && MC.cnnTrainer._pure) || MC.bpTrainer._pure;
  const PHASES = ['fw', 'bw', 'up', 're'];
  const MAIN = ['x', 'z', 'a', 'p', 'h', 'o', 'L'];

  /* ------------------------------------------------------------------ тексты */
  const TXT = {
    ru: {
      title: '3D-модель сети: приблизить, раскрыть, разобрать до числа',
      intro: 'Каждый слой — пластины карт в пространстве: вход, ядра над стрелкой, карты свёртки, активации и пулинга, вектор $\\mathbf h$, веса и выход; между слоями подписано, какая операция их связывает. Тяните — вращать; Ctrl + колесо, колесо после щелчка по сцене или два пальца — приближать; Shift + тянуть или правая кнопка — сдвигать; «3D | Спереди» — готовые ракурсы (спереди сеть читается как плоская схема). Наведите на клетку — подсветятся клетки, из которых она считается и на которые влияет; щелчок приближает клетку и показывает её путь, двойной щелчок по слою раскрывает слой. «Разобрать вычисление» показывает каждое произведение, «Пошагово» складывает их по одному, «Глубже» раскрывает, откуда взялся сам множитель.',
      levels: ['сеть', 'слой', 'клетка', 'вычисление', 'множитель'], level: 'Уровень',
      root: 'Вся сеть', layersLbl: 'Слои',
      L: { x: 'Вход X', k: 'Ядра K, b', z: 'Свёртка Z', a: 'Активация A', p: 'Пулинг P', h: 'Вектор h', w: 'Веса W, c', o: 'Выход ŷ', L: 'Потери L' },
      LB: { x: '∂L/∂X', k: '∂L/∂K, ∂L/∂b', z: 'δ = ∂L/∂Z', a: '∂L/∂A', p: '∂L/∂P', h: '∂L/∂h', w: '∂L/∂W, ∂L/∂c', o: 'δ° = ∂L/∂o', L: 'L' },
      LU: { k: 'Новые K, b', w: 'Новые W, c' },
      phase: { fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', re: 'Проверка' },
      iter: 'Шаг обучения', chan: (c) => 'канал ' + c, filt: (f) => 'фильтр ' + f, yLab: 'ответ y', pad: 'отступ (нули)',
      btn: {
        reset: 'Вся сеть', zin: 'Приблизить', zout: 'Отдалить', numbers: 'Числа', links: 'Все связи', spread: 'Раздвинуть стопки',
        up: 'На уровень выше', open: 'Раскрыть слой', explode: 'Разобрать вычисление', path: 'Путь до входа', ask: 'Спросить наставника',
        reveal: 'Показать числа шага', pass: 'Проход по слоям', back: 'Назад к сети',
      },
      revealWarn: 'Числа нерешённого шага выдают ответ: шаг будет отмечен как подсмотренный (минус звезда).',
      keys: 'Клавиши (фокус на сцене): ← → ↑ ↓ — вращать, у выбранной клетки — соседняя клетка, в разборе — соседнее произведение; Shift + стрелки — сдвигать; [ ] — по пути клетки назад и вперёд; Enter — разобрать вычисление; Backspace — назад; + − — приблизить; 0 — вся сеть; Esc — уровень выше; F — во весь экран.',
      wheel: 'Щёлкните по сцене или держите Ctrl, чтобы приближать колесом.',
      unknown: '«?» — число шага, который вы ещё не решили.',
      shapes: 'Формы и параметры', head: ['Слой', 'Форма', 'Параметры'], total: 'Всего параметров',
      flow: 'Путь данных', rf: (h, w) => 'Одна клетка последней карты видит ' + h + '×' + w + ' пикселей входа (рецептивное поле).',
      lay: {
        x: 'Картинка из $C$ каналов размера $H\\times W$; пунктир вокруг — отступ из нулей.',
        k: 'Фильтр — $C$ ядер $k\\times k$ и сдвиг $b$. Одно ядро проходит по всем окнам входа: веса общие.',
        z: 'Клетка карты — сумма произведений окна входа на ядро плюс $b$; окно сдвигается на шаг $s$.',
        a: 'Активация поклеточно: $a = \\varphi(z)$.',
        p: 'Пулинг окном $2\\times 2$ сжимает карту: максимум или среднее.',
        h: 'Выпрямление: карты по строкам, фильтр за фильтром — в один вектор.',
        w: 'Выходной слой: $\\mathbf o = W\\mathbf h + \\mathbf c$, строка $W$ — веса одного выхода.',
        o: 'Выход сети $\\hat y$ рядом с ответом $y$.',
        L: 'Потери — одно число: насколько выход далёк от ответа.',
      },
      layB: {
        x: 'Градиент по входу: каждый пиксель собирает $\\delta\\cdot k$ со всех окон, которые его накрывали.',
        k: 'Градиент ядра — сумма по всем окнам: $\\partial L/\\partial k_{uv} = \\sum_{i,j}\\delta_{ij}x_{\\dots}$.',
        z: '$\\delta = \\partial L/\\partial z = \\partial L/\\partial a\\cdot\\varphi\'(z)$.',
        a: 'Градиент по карте активаций — из пулинга или прямо из вектора $\\mathbf h$.',
        p: 'Градиент по клетке пулинга — столбец $W^{\\mathsf T}\\delta^{\\circ}$, свёрнутый в форму карты.',
        h: '$\\partial L/\\partial\\mathbf h = W^{\\mathsf T}\\delta^{\\circ}$.',
        w: '$\\partial L/\\partial W = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\partial L/\\partial\\mathbf c = \\delta^{\\circ}$.',
        o: 'Ошибка выхода — с неё начинается обратный проход.',
        L: 'Потери — отсюда обратный проход идёт назад.',
      },
      stats: (mn, mx, mean, n) => 'наименьшее ' + mn + ' · наибольшее ' + mx + ' · среднее ' + mean + ' · клеток ' + n,
      zeros: (z, n) => 'нулей ' + z + ' из ' + n + ' (ReLU не пропускает градиент через них)',
      hiddenLayer: 'Числа слоя откроются, когда вы решите его шаг.',
      dep: 'Зависит от', inf: 'Влияет на', cells: (n) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'клетка' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'клетки' : 'клеток'),
      det: { win: (c) => 'окно X' + c, ker: (c) => 'ядро K' + c, prod: 'произведения', sum: 'Σ', b: 'b', z: 'z', a: 'a', p: 'p', h: 'h', o: 'o', yh: 'ŷ', y: 'y', L: 'L', g: 'градиент', d: 'δ', dA: '∂L/∂a', phi: 'φ′(z)', dO: 'δ°', w: 'w', c: 'c', old: 'было', new: 'стало', eta: '−η', dmap: 'карта δ', xs: 'пиксели под элементом', terms: 'слагаемые', ks: 'элементы ядра', wcol: 'столбец W', dOv: 'δ° выходов', sq: '½(ŷ − y)²', gA: 'в окно A', gP: '∂L/∂p' },
      detT: (nm) => 'Разбор: ' + nm, termT: 'Множитель', termOf: (a, b, v) => a + ' · ' + b + ' = ' + v,
      prodHint: 'Щёлкните произведение — подсветятся оба множителя и их места в сети.',
      stage: {
        conv: (nm) => nm + ': окно входа ⊙ ядро, сумма, плюс b', act: 'Активация поклеточно: A = φ(Z)', pool: (nm) => nm + ': окно 2×2 карты A',
        flat: 'Выпрямление: карты по строкам → вектор h', fc: (nm) => nm + ' = строка W · h + c', loss: 'Потери L из выхода и ответа',
        bo: 'δ° = ∂L/∂o — начало обратного прохода', bgw: '∂L/∂W = δ° hᵀ, ∂L/∂c = δ°', bh: '∂L/∂h = Wᵀ δ° → обратно в форму карты',
        bp: 'Через пулинг: градиент окна — в клетки A', bz: 'δ = ∂L/∂A · φ′(Z)', bk: (nm) => nm + ' = Σ по окнам δ · x', bb: (nm) => nm + ' = Σ δ', bx: 'Градиент по входу: δ · k со всех окон',
        up: 'Каждый параметр: θ + (−η · ∂L/∂θ)',
      },
      hidden: 'число откроется, когда вы решите этот шаг',
      askText: (what) => 'Объясни на 3D-модели свёрточной сети клетку «' + what + '»: откуда это число, какие клетки входа на него влияют и как оно участвует в обучении.',
      noWebgl: '',
      row: 'строка', col: 'столбец', pos: (n) => 'элемент ' + n,
      view: { lbl: 'Вид', iso: '3D', front: 'Спереди' },
      legend: { neg: '< 0', pos: '> 0', unk: 'не решено', rel: 'яркость — |значение| относительно слоя', max: (m) => '|max| = ' + m },
      hist: 'Распределение значений', histN: (n) => n + ' в столбце',
      op: {
        conv: (k) => 'свёртка ' + k + '×' + k, convSub: (st, pd) => 'шаг ' + st + (pd ? ' · отступ ' + pd : ''),
        pool: { max: 'max 2×2', avg: 'среднее 2×2' }, flat: 'выпрямление', fc: 'W h + c',
        bFc: 'Wᵀ δ°', bFlat: 'обратно в карты', bPool: { max: 'к максимуму', avg: '¼ в каждую' }, bAct: '· φ′(z)', bConv: 'δ ⋆ X → ∂K', bConvX: 'δ ⋆ K → ∂X',
      },
      btn2: { steps: 'Пошагово', deeper: (nm) => 'Глубже: ' + nm, back: (nm) => 'Назад: ' + nm },
      runSum: (k, n, v) => 'Сумма первых ' + k + ' из ' + n + ' произведений: ' + v,
      deeperHint: 'Каждый множитель — тоже клетка сети: «Глубже» раскрывает, откуда берётся он сам.',
    },
    en: {
      title: '3D model of the network: zoom in, open up, break down to a number',
      intro: 'Every layer is a set of map plates in space: the input, the kernels above the arrow, the convolution, activation and pooling maps, the vector $\\mathbf h$, the weights and the output; between the layers it says which operation links them. Drag to rotate; Ctrl + wheel, the wheel after a click on the scene or two fingers to zoom; Shift + drag or the right button to pan; “3D | Front” are ready angles (from the front the network reads as a flat diagram). Hover over a cell to light up the cells it is computed from and the cells it affects; a click zooms in on the cell and shows its path, a double click on a layer opens the layer. “Break down the computation” shows every product, “Step by step” adds them one by one, “Deeper” opens where the factor itself comes from.',
      levels: ['network', 'layer', 'cell', 'computation', 'factor'], level: 'Level',
      root: 'Whole network', layersLbl: 'Layers',
      L: { x: 'Input X', k: 'Kernels K, b', z: 'Convolution Z', a: 'Activation A', p: 'Pooling P', h: 'Vector h', w: 'Weights W, c', o: 'Output ŷ', L: 'Loss L' },
      LB: { x: '∂L/∂X', k: '∂L/∂K, ∂L/∂b', z: 'δ = ∂L/∂Z', a: '∂L/∂A', p: '∂L/∂P', h: '∂L/∂h', w: '∂L/∂W, ∂L/∂c', o: 'δ° = ∂L/∂o', L: 'L' },
      LU: { k: 'New K, b', w: 'New W, c' },
      phase: { fw: 'Forward pass', bw: 'Backward pass', up: 'Update', re: 'Check' },
      iter: 'Training step', chan: (c) => 'channel ' + c, filt: (f) => 'filter ' + f, yLab: 'answer y', pad: 'padding (zeros)',
      btn: {
        reset: 'Whole network', zin: 'Zoom in', zout: 'Zoom out', numbers: 'Numbers', links: 'All links', spread: 'Spread the stacks',
        up: 'One level up', open: 'Open the layer', explode: 'Break down the computation', path: 'Path to the input', ask: 'Ask the tutor',
        reveal: 'Show the numbers of the step', pass: 'Pass through the layers', back: 'Back to the network',
      },
      revealWarn: 'The numbers of an unsolved step give away the answer: the step will be marked as peeked (one star less).',
      keys: 'Keys (focus on the scene): ← → ↑ ↓ — rotate, with a selected cell — the neighbouring cell, in a breakdown — the neighbouring product; Shift + arrows — pan; [ ] — back and forward along the path of the cell; Enter — break down the computation; Backspace — back; + − — zoom; 0 — whole network; Esc — one level up; F — full screen.',
      wheel: 'Click the scene or hold Ctrl to zoom with the wheel.',
      unknown: '“?” — a number of a step you have not solved yet.',
      shapes: 'Shapes and parameters', head: ['Layer', 'Shape', 'Parameters'], total: 'Parameters in total',
      flow: 'Data path', rf: (h, w) => 'One cell of the last map sees ' + h + '×' + w + ' input pixels (the receptive field).',
      lay: {
        x: 'A picture of $C$ channels of size $H\\times W$; the dashed frame around it is the zero padding.',
        k: 'A filter is $C$ kernels $k\\times k$ and a bias $b$. One kernel walks over all input windows: the weights are shared.',
        z: 'A cell of the map is the sum of products of an input window and the kernel plus $b$; the window moves by the stride $s$.',
        a: 'Activation cell by cell: $a = \\varphi(z)$.',
        p: 'Pooling with a $2\\times 2$ window shrinks the map: the maximum or the mean.',
        h: 'Flattening: the maps row by row, filter after filter — into one vector.',
        w: 'The output layer: $\\mathbf o = W\\mathbf h + \\mathbf c$, a row of $W$ holds the weights of one output.',
        o: 'The network output $\\hat y$ next to the answer $y$.',
        L: 'The loss is one number: how far the output is from the answer.',
      },
      layB: {
        x: 'The gradient with respect to the input: every pixel collects $\\delta\\cdot k$ from all windows that covered it.',
        k: 'The kernel gradient is a sum over all windows: $\\partial L/\\partial k_{uv} = \\sum_{i,j}\\delta_{ij}x_{\\dots}$.',
        z: '$\\delta = \\partial L/\\partial z = \\partial L/\\partial a\\cdot\\varphi\'(z)$.',
        a: 'The gradient of the activation map — from pooling or straight from the vector $\\mathbf h$.',
        p: 'The gradient of a pooling cell — the column $W^{\\mathsf T}\\delta^{\\circ}$ folded back into the map shape.',
        h: '$\\partial L/\\partial\\mathbf h = W^{\\mathsf T}\\delta^{\\circ}$.',
        w: '$\\partial L/\\partial W = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\partial L/\\partial\\mathbf c = \\delta^{\\circ}$.',
        o: 'The output error — the backward pass starts with it.',
        L: 'The loss — the backward pass goes back from here.',
      },
      stats: (mn, mx, mean, n) => 'smallest ' + mn + ' · largest ' + mx + ' · mean ' + mean + ' · cells ' + n,
      zeros: (z, n) => z + ' zeros out of ' + n + ' (ReLU passes no gradient through them)',
      hiddenLayer: 'The numbers of the layer open when you solve its step.',
      dep: 'Depends on', inf: 'Affects', cells: (n) => n + ' cell' + (n === 1 ? '' : 's'),
      det: { win: (c) => 'window X' + c, ker: (c) => 'kernel K' + c, prod: 'products', sum: 'Σ', b: 'b', z: 'z', a: 'a', p: 'p', h: 'h', o: 'o', yh: 'ŷ', y: 'y', L: 'L', g: 'gradient', d: 'δ', dA: '∂L/∂a', phi: 'φ′(z)', dO: 'δ°', w: 'w', c: 'c', old: 'old', new: 'new', eta: '−η', dmap: 'map δ', xs: 'pixels under the element', terms: 'terms', ks: 'kernel elements', wcol: 'column of W', dOv: 'δ° of the outputs', sq: '½(ŷ − y)²', gA: 'into window A', gP: '∂L/∂p' },
      detT: (nm) => 'Breakdown: ' + nm, termT: 'Factor', termOf: (a, b, v) => a + ' · ' + b + ' = ' + v,
      prodHint: 'Click a product — both factors and their places in the network light up.',
      stage: {
        conv: (nm) => nm + ': input window ⊙ kernel, sum, plus b', act: 'Activation cell by cell: A = φ(Z)', pool: (nm) => nm + ': a 2×2 window of the map A',
        flat: 'Flattening: the maps row by row → the vector h', fc: (nm) => nm + ' = row of W · h + c', loss: 'The loss L from the output and the answer',
        bo: 'δ° = ∂L/∂o — the start of the backward pass', bgw: '∂L/∂W = δ° hᵀ, ∂L/∂c = δ°', bh: '∂L/∂h = Wᵀ δ° → back into the map shape',
        bp: 'Through pooling: the window gradient goes into the cells of A', bz: 'δ = ∂L/∂A · φ′(Z)', bk: (nm) => nm + ' = Σ over windows δ · x', bb: (nm) => nm + ' = Σ δ', bx: 'The input gradient: δ · k from all windows',
        up: 'Every parameter: θ + (−η · ∂L/∂θ)',
      },
      hidden: 'the number opens when you solve this step',
      askText: (what) => 'Using the 3D model of the convolutional network, explain the cell “' + what + '”: where this number comes from, which input cells affect it and how it takes part in training.',
      noWebgl: '',
      row: 'row', col: 'column', pos: (n) => 'element ' + n,
      view: { lbl: 'View', iso: '3D', front: 'Front' },
      legend: { neg: '< 0', pos: '> 0', unk: 'not solved', rel: 'brightness — |value| relative to the layer', max: (m) => '|max| = ' + m },
      hist: 'Distribution of the values', histN: (n) => n + ' in the bar',
      op: {
        conv: (k) => 'conv ' + k + '×' + k, convSub: (st, pd) => 'stride ' + st + (pd ? ' · padding ' + pd : ''),
        pool: { max: 'max 2×2', avg: 'mean 2×2' }, flat: 'flatten', fc: 'W h + c',
        bFc: 'Wᵀ δ°', bFlat: 'unflatten', bPool: { max: 'to the max', avg: '¼ to each' }, bAct: '· φ′(z)', bConv: 'δ ⋆ X → ∂K', bConvX: 'δ ⋆ K → ∂X',
      },
      btn2: { steps: 'Step by step', deeper: (nm) => 'Deeper: ' + nm, back: (nm) => 'Back: ' + nm },
      runSum: (k, n, v) => 'Sum of the first ' + k + ' of ' + n + ' products: ' + v,
      deeperHint: 'Every factor is a cell of the network too: “Deeper” opens where it comes from.',
    },
    uz: {
      title: 'Tarmoqning 3D modeli: yaqinlashtirish, ochish, songacha tahlil qilish',
      intro: 'Har bir qatlam — fazodagi xarita plastinalari: kirish, strelka ustidagi yadrolar, svyortka, aktivatsiya va puling xaritalari, $\\mathbf h$ vektor, vaznlar va chiqish; qatlamlar orasida ularni qaysi amal bog‘lashi yozilgan. Sudrang — aylantirish; Ctrl + g‘ildirak, sahnani bosgandan keyin g‘ildirak yoki ikki barmoq — yaqinlashtirish; Shift + sudrash yoki o‘ng tugma — siljitish; «3D | Oldidan» — tayyor burchaklar (oldidan tarmoq tekis sxema kabi o‘qiladi). Katak ustiga olib boring — u qaysi kataklardan hisoblanishi va qaysilariga ta’sir qilishi yoritiladi; bosish katakni yaqinlashtirib, yo‘lini ko‘rsatadi, qatlamni ikki marta bosish uni ochadi. «Hisobni tahlil qilish» har bir ko‘paytmani ko‘rsatadi, «Qadamma-qadam» ularni birma-bir qo‘shadi, «Chuqurroq» ko‘paytuvchining o‘zi qayerdan kelganini ochadi.',
      levels: ['tarmoq', 'qatlam', 'katak', 'hisob', 'ko‘paytuvchi'], level: 'Daraja',
      root: 'Butun tarmoq', layersLbl: 'Qatlamlar',
      L: { x: 'Kirish X', k: 'Yadrolar K, b', z: 'Svyortka Z', a: 'Aktivatsiya A', p: 'Puling P', h: 'h vektor', w: 'Vaznlar W, c', o: 'Chiqish ŷ', L: 'Yo‘qotish L' },
      LB: { x: '∂L/∂X', k: '∂L/∂K, ∂L/∂b', z: 'δ = ∂L/∂Z', a: '∂L/∂A', p: '∂L/∂P', h: '∂L/∂h', w: '∂L/∂W, ∂L/∂c', o: 'δ° = ∂L/∂o', L: 'L' },
      LU: { k: 'Yangi K, b', w: 'Yangi W, c' },
      phase: { fw: 'To‘g‘ri o‘tish', bw: 'Teskari o‘tish', up: 'Yangilash', re: 'Tekshiruv' },
      iter: 'O‘qitish qadami', chan: (c) => c + '-kanal', filt: (f) => f + '-filtr', yLab: 'javob y', pad: 'to‘ldirish (nollar)',
      btn: {
        reset: 'Butun tarmoq', zin: 'Yaqinlashtirish', zout: 'Uzoqlashtirish', numbers: 'Sonlar', links: 'Barcha bog‘lanishlar', spread: 'To‘plamlarni yoyish',
        up: 'Bir daraja yuqoriga', open: 'Qatlamni ochish', explode: 'Hisobni tahlil qilish', path: 'Kirishgacha yo‘l', ask: 'Ustozdan so‘rash',
        reveal: 'Qadam sonlarini ko‘rsatish', pass: 'Qatlamlar bo‘ylab o‘tish', back: 'Tarmoqqa qaytish',
      },
      revealWarn: 'Yechilmagan qadam sonlari javobni ochadi: qadam ko‘rib olingan deb belgilanadi (bitta yulduz kam).',
      keys: 'Tugmalar (sahnada fokus): ← → ↑ ↓ — aylantirish, tanlangan katakda — qo‘shni katak, tahlilda — qo‘shni ko‘paytma; Shift + strelkalar — siljitish; [ ] — katak yo‘li bo‘ylab orqaga va oldinga; Enter — hisobni tahlil qilish; Backspace — orqaga; + − — yaqinlashtirish; 0 — butun tarmoq; Esc — bir daraja yuqoriga; F — to‘liq ekran.',
      wheel: 'G‘ildirak bilan yaqinlashtirish uchun sahnani bosing yoki Ctrl ni bosib turing.',
      unknown: '«?» — siz hali yechmagan qadam soni.',
      shapes: 'Shakllar va parametrlar', head: ['Qatlam', 'Shakl', 'Parametrlar'], total: 'Jami parametrlar',
      flow: 'Ma’lumot yo‘li', rf: (h, w) => 'Oxirgi xaritaning bitta katagi kirishning ' + h + '×' + w + ' pikselini ko‘radi (retseptiv maydon).',
      lay: {
        x: '$H\\times W$ o‘lchamli $C$ kanalli rasm; atrofidagi punktir — nollardan iborat to‘ldirish.',
        k: 'Filtr — $C$ ta $k\\times k$ yadro va $b$ siljish. Bitta yadro kirishning barcha oynalaridan o‘tadi: vaznlar umumiy.',
        z: 'Xarita katagi — kirish oynasi va yadro ko‘paytmalari yig‘indisi plyus $b$; oyna $s$ qadamga suriladi.',
        a: 'Aktivatsiya katakma-katak: $a = \\varphi(z)$.',
        p: '$2\\times 2$ oynali puling xaritani kichraytiradi: maksimum yoki o‘rtacha.',
        h: 'Tekislash: xaritalar satrma-satr, filtr ketidan filtr — bitta vektorga.',
        w: 'Chiqish qatlami: $\\mathbf o = W\\mathbf h + \\mathbf c$, $W$ satri — bitta chiqish vaznlari.',
        o: 'Tarmoq chiqishi $\\hat y$ javob $y$ yonida.',
        L: 'Yo‘qotish — bitta son: chiqish javobdan qanchalik uzoq.',
      },
      layB: {
        x: 'Kirish bo‘yicha gradiyent: har piksel uni yopgan barcha oynalardan $\\delta\\cdot k$ ni yig‘adi.',
        k: 'Yadro gradiyenti — barcha oynalar bo‘yicha yig‘indi: $\\partial L/\\partial k_{uv} = \\sum_{i,j}\\delta_{ij}x_{\\dots}$.',
        z: '$\\delta = \\partial L/\\partial z = \\partial L/\\partial a\\cdot\\varphi\'(z)$.',
        a: 'Aktivatsiya xaritasi bo‘yicha gradiyent — puling orqali yoki to‘g‘ridan-to‘g‘ri $\\mathbf h$ vektordan.',
        p: 'Puling katagi bo‘yicha gradiyent — xarita shakliga qaytarilgan $W^{\\mathsf T}\\delta^{\\circ}$ ustuni.',
        h: '$\\partial L/\\partial\\mathbf h = W^{\\mathsf T}\\delta^{\\circ}$.',
        w: '$\\partial L/\\partial W = \\delta^{\\circ}\\mathbf h^{\\mathsf T}$, $\\partial L/\\partial\\mathbf c = \\delta^{\\circ}$.',
        o: 'Chiqish xatosi — teskari o‘tish shundan boshlanadi.',
        L: 'Yo‘qotish — teskari o‘tish shu yerdan orqaga ketadi.',
      },
      stats: (mn, mx, mean, n) => 'eng kichik ' + mn + ' · eng katta ' + mx + ' · o‘rtacha ' + mean + ' · kataklar ' + n,
      zeros: (z, n) => n + ' tadan ' + z + ' ta nol (ReLU ular orqali gradiyent o‘tkazmaydi)',
      hiddenLayer: 'Qatlam sonlari uning qadamini yechganingizda ochiladi.',
      dep: 'Bog‘liq', inf: 'Ta’sir qiladi', cells: (n) => n + ' ta katak',
      det: { win: (c) => 'X oynasi' + c, ker: (c) => 'K yadro' + c, prod: 'ko‘paytmalar', sum: 'Σ', b: 'b', z: 'z', a: 'a', p: 'p', h: 'h', o: 'o', yh: 'ŷ', y: 'y', L: 'L', g: 'gradiyent', d: 'δ', dA: '∂L/∂a', phi: 'φ′(z)', dO: 'δ°', w: 'w', c: 'c', old: 'eski', new: 'yangi', eta: '−η', dmap: 'δ xarita', xs: 'element ostidagi piksellar', terms: 'qo‘shiluvchilar', ks: 'yadro elementlari', wcol: 'W ustuni', dOv: 'chiqishlar δ°', sq: '½(ŷ − y)²', gA: 'A oynasiga', gP: '∂L/∂p' },
      detT: (nm) => 'Tahlil: ' + nm, termT: 'Ko‘paytuvchi', termOf: (a, b, v) => a + ' · ' + b + ' = ' + v,
      prodHint: 'Ko‘paytmani bosing — ikkala ko‘paytuvchi va ularning tarmoqdagi o‘rni yoritiladi.',
      stage: {
        conv: (nm) => nm + ': kirish oynasi ⊙ yadro, yig‘indi, plyus b', act: 'Katakma-katak aktivatsiya: A = φ(Z)', pool: (nm) => nm + ': A xaritaning 2×2 oynasi',
        flat: 'Tekislash: xaritalar satrma-satr → h vektor', fc: (nm) => nm + ' = W satri · h + c', loss: 'Chiqish va javobdan yo‘qotish L',
        bo: 'δ° = ∂L/∂o — teskari o‘tish boshi', bgw: '∂L/∂W = δ° hᵀ, ∂L/∂c = δ°', bh: '∂L/∂h = Wᵀ δ° → xarita shakliga qaytadi',
        bp: 'Puling orqali: oyna gradiyenti A kataklariga', bz: 'δ = ∂L/∂A · φ′(Z)', bk: (nm) => nm + ' = oynalar bo‘yicha Σ δ · x', bb: (nm) => nm + ' = Σ δ', bx: 'Kirish bo‘yicha gradiyent: barcha oynalardan δ · k',
        up: 'Har bir parametr: θ + (−η · ∂L/∂θ)',
      },
      hidden: 'son shu qadamni yechganingizda ochiladi',
      askText: (what) => 'Svyortkali tarmoqning 3D modelida «' + what + '» katagini tushuntir: bu son qayerdan, kirishning qaysi kataklari unga ta’sir qiladi va u o‘qitishda qanday qatnashadi.',
      noWebgl: '',
      row: 'satr', col: 'ustun', pos: (n) => n + '-element',
      view: { lbl: 'Ko‘rinish', iso: '3D', front: 'Oldidan' },
      legend: { neg: '< 0', pos: '> 0', unk: 'yechilmagan', rel: 'yorqinlik — qatlamga nisbatan |qiymat|', max: (m) => '|max| = ' + m },
      hist: 'Qiymatlar taqsimoti', histN: (n) => 'ustunda ' + n + ' ta',
      op: {
        conv: (k) => 'svyortka ' + k + '×' + k, convSub: (st, pd) => 'qadam ' + st + (pd ? ' · to‘ldirish ' + pd : ''),
        pool: { max: 'max 2×2', avg: 'o‘rtacha 2×2' }, flat: 'tekislash', fc: 'W h + c',
        bFc: 'Wᵀ δ°', bFlat: 'xaritalarga', bPool: { max: 'maksimumga', avg: 'har biriga ¼' }, bAct: '· φ′(z)', bConv: 'δ ⋆ X → ∂K', bConvX: 'δ ⋆ K → ∂X',
      },
      btn2: { steps: 'Qadamma-qadam', deeper: (nm) => 'Chuqurroq: ' + nm, back: (nm) => 'Orqaga: ' + nm },
      runSum: (k, n, v) => n + ' ta ko‘paytmadan birinchi ' + k + ' tasining yig‘indisi: ' + v,
      deeperHint: 'Har bir ko‘paytuvchi ham tarmoq katagi: «Chuqurroq» u qayerdan kelishini ochadi.',
    },
  };
  const TX = (lang) => TXT[lang] || TXT.ru;

  /* ------------------------------------------------------------------ имена без TeX */
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const subs = (x) => String(x).replace(/\d/g, (c) => SUB[+c]);
  const sups = (x) => String(x).replace(/\d/g, (c) => SUP[+c]).replace('(', '⁽').replace(')', '⁾');
  /** TeX-имя движка (x_{1,12}, k^{(1)}_{1,2,11}, \frac{\partial L}{\partial w_{2}}) → строка для SVG. */
  function plain(tex) {
    let s = String(tex || '');
    s = s.replace(/\\frac\{\\partial L\}\{\\partial ((?:[^{}]|\{[^{}]*\})*)\}/g, (_, x) => '∂L/∂' + plain(x));
    s = s.replace(/\\hat\s*y/g, 'ŷ').replace(/\^\{\\circ\}/g, '°').replace(/\\circ/g, '°').replace(/\\delta/g, 'δ').replace(/\\sigma/g, 'σ')
      .replace(/\\varphi/g, 'φ').replace(/\\eta/g, 'η').replace(/\\mathbf\s*/g, '').replace(/\\,/g, '');
    s = s.replace(/\^\{(\([^}]*\))\}/g, (_, x) => sups(x));
    s = s.replace(/_\{([^}]*)\}/g, (_, x) => subs(x));
    s = s.replace(/_(\d)/g, (_, x) => subs(x));
    return s.replace(/[{}\\]/g, '').replace(/\s+/g, ' ').trim();
  }

  const R = (n) => Array.from({ length: n }, (_, k) => k);
  const idOf = (...a) => a.join(':');

  /* ------------------------------------------------------------------ модель слоёв */
  /**
   * Слои одной фазы. Срез — {sid, layer, label, rows, cols, cells[r][c] = {id, q, v, show}, pad, group, idx, n, kind}.
   * known(key) — решён ли шаг ленты (MC.cnnViews.knownFn).
   */
  function model(p, t, phase, known, lang) {
    const X = TX(lang);
    const AA = A();
    const s = p.cnn;
    const d = AA.dims(s);
    const F = V().frame(p, t, phase);
    const C = F.cols;
    known = known || (() => true);
    // шаг виден, если решён он сам и его запасной ключ (h: в «Кратко» шага выпрямления нет — открывает пулинг)
    const isK = (c) => !c || !c.key || (known(c.key) && (!c.alt || known(c.alt)));
    const layers = [];
    const grid = (M, idf, qf, show) => M.map((row, i) => row.map((v, j) => ({ id: idf(i, j), q: qf ? qf(i, j) : null, v, show })));
    const T = phase === 'bw' ? X.LB : phase === 'up' ? Object.assign({}, X.L, X.LU) : X.L;
    const add = (key, slices, extra) => layers.push(Object.assign({ key, title: T[key], slices }, extra || {}));
    if (C.x) {
      const plainX = phase === 'bw' && !s.gx;
      const show = plainX || isK(C.x);
      const maps = plainX ? s.x : C.x.maps;
      add('x', maps.map((M, c) => ({ sid: 'x/' + c, layer: 'x', label: d.C > 1 ? X.chan(c + 1) : '', rows: d.H, cols: d.Wd, pad: d.pad, group: 0, idx: c, n: d.C, kind: 'map',
        cells: grid(M, (i, j) => idOf('x', c, i, j), (i, j) => ({ g: 'x', c, i, j }), show) })), { key0: C.x.key, show, dim: plainX });
      if (plainX) layers[layers.length - 1].title = X.L.x;
    }
    if (C.k) {
      const show = isK(C.k);
      const sl = [];
      C.k.K.forEach((kf, f) => {
        kf.forEach((kc, c) => sl.push({ sid: 'k/' + f + '/' + c, layer: 'k', label: (d.F > 1 ? X.filt(f + 1) : '') + (d.C > 1 ? (d.F > 1 ? ', ' : '') + X.chan(c + 1) : ''), rows: d.k, cols: d.k, group: f, idx: c, n: d.C, kind: 'map',
          cells: grid(kc, (u, v) => idOf('k', f, c, u, v), (u, v) => ({ g: 'k', f, c, u, v }), show) }));
        sl.push({ sid: 'b/' + f, layer: 'k', label: 'b' + (d.F > 1 ? subs(f + 1) : ''), rows: 1, cols: 1, group: f, idx: d.C, n: d.C, kind: 'bias',
          cells: [[{ id: idOf('b', f), q: { g: 'b', f }, v: C.k.b[f], show }]] });
      });
      add('k', sl, { key0: C.k.key, show, groups: d.F });
    }
    for (const key of ['z', 'a', 'p']) {
      const c0 = C[key];
      if (!c0) continue;
      const show = isK(c0);
      add(key, c0.maps.map((M, f) => ({ sid: key + '/' + f, layer: key, label: d.F > 1 ? X.filt(f + 1) : '', rows: M.length, cols: M[0].length, group: 0, idx: f, n: d.F, kind: 'map',
        cells: grid(M, (i, j) => idOf(key, f, i, j), (i, j) => ({ g: key, f, i, j }), show) })), { key0: c0.key, show });
    }
    if (C.h) {
      const show = isK(C.h);
      add('h', [{ sid: 'h', layer: 'h', label: '', rows: d.flat, cols: 1, group: 0, idx: 0, n: 1, kind: 'vec',
        cells: C.h.vec.map((v, k) => [{ id: idOf('h', k), q: { g: 'h', k }, v, show }]) }], { key0: C.h.key, show });
    }
    if (C.w) {
      const show = isK(C.w);
      add('w', [
        { sid: 'w', layer: 'w', label: 'W', rows: d.nO, cols: d.flat, group: 0, idx: 0, n: 1, kind: 'mat', cells: grid(C.w.W, (i, k) => idOf('w', i, k), (i, k) => ({ g: 'w', i, k }), show) },
        { sid: 'c', layer: 'w', label: 'c', rows: d.nO, cols: 1, group: 1, idx: 0, n: 1, kind: 'vec', cells: C.w.c.map((v, i) => [{ id: idOf('c', i), q: { g: 'c', i }, v, show }]) },
      ], { key0: C.w.key, show });
    }
    if (C.o) {
      const show = isK(C.o);
      const vals = C.o.delta ? C.o.o : s.out === 'id' ? C.o.o : C.o.yh;
      const sl = [{ sid: 'o', layer: 'o', label: C.o.delta ? 'δ°' : 'ŷ', rows: d.nO, cols: 1, group: 0, idx: 0, n: 1, kind: 'vec', cells: vals.map((v, i) => [{ id: idOf('o', i), q: { g: 'o', i }, v, show }]) }];
      if (!C.o.delta) sl.push({ sid: 'y', layer: 'o', label: 'y', rows: d.nO, cols: 1, group: 1, idx: 0, n: 1, kind: 'vec', aux: true, cells: s.y.map((v, i) => [{ id: idOf('y', i), q: null, v, show: true }]) });
      add('o', sl, { key0: C.o.key, show });
    }
    if (C.L) {
      const show = isK(C.L);
      add('L', [{ sid: 'L', layer: 'L', label: '', rows: 1, cols: 1, group: 0, idx: 0, n: 1, kind: 'scalar', cells: [[{ id: 'L', q: { g: 'L' }, v: C.L.v, show }]] }], { key0: C.L.key, show });
    }
    const byKey = {};
    layers.forEach((L) => { byKey[L.key] = L; });
    return { p, t, phase, d, s, layers, byKey };
  }

  /* ------------------------------------------------------------------ места в пространстве */
  const SHEET = 0.9;
  const LGAP = 4.6;
  const VGAP = 4.8;
  const CELL = 0.88;
  /** Толщина пластины карты (её бока видны при повороте). */
  const THK = 0.24;
  /**
   * Центр каждого среза. Карта лежит в плоскости x-y лицом к зрителю (строки — вниз по y, столбцы — вправо по x),
   * слои идут слева направо вдоль x, каналы и фильтры одного слоя — стопкой в глубину (вдоль −z).
   * spread[слой] 0…1: 0 — стопка, 1 — карты друг под другом (так видно каждую спереди). Ядра K висят над промежутком
   * X → Z, веса W и сдвиги c — над промежутком h → ŷ; в фазе «Обновление» карт нет — K и W встают в ряд после входа.
   * Возвращает {slices: {sid: {x, y, z, rows, cols, pad}}, layers: {key: {x, y, z, w, h, depth}}, det, bounds}.
   */
  function layout(M, spread, det, vert) {
    spread = spread || {};
    const sp = (k) => Math.max(0, Math.min(1, spread[k] || 0));
    const lerp = (a, b, u) => a + (b - a) * u;
    const out = { slices: {}, layers: {} };
    let cursor = 0;
    // вдоль сети: горизонтально — слева направо, вертикально (узкий экран) — сверху вниз
    for (const key of MAIN) {
      const L = M.byKey[key];
      if (!L) continue;
      const main = L.slices.filter((x) => !x.aux);
      const aux = L.slices.filter((x) => x.aux);
      const n = main.length;
      const pad = main[0].pad || 0;
      const rows = main[0].rows + 2 * pad;
      const cols = main[0].cols + 2 * pad;
      const u = sp(key);
      const auxW = aux.length ? 1.6 : 0;
      if (!vert) {
        const w = cols + auxW;
        const x0 = cursor + cols / 2;
        const hh = lerp(rows, n * rows + (n - 1) * 1.4, u);
        main.forEach((x) => {
          const off = x.idx - (n - 1) / 2;
          out.slices[x.sid] = { x: x0, y: lerp(0, -off * (rows + 1.4), u), z: lerp(-off * SHEET, 0, u), rows: x.rows, cols: x.cols, pad: x.pad || 0 };
        });
        aux.forEach((x) => { out.slices[x.sid] = { x: x0 + cols / 2 + 1.1, y: 0, z: 0, rows: x.rows, cols: x.cols, pad: 0 }; });
        out.layers[key] = { x: cursor + w / 2, y: 0, z: 0, w, h: hh, depth: (n - 1) * SHEET * (1 - u) };
        cursor += w + LGAP;
      } else {
        const ww = lerp(cols, n * cols + (n - 1) * 1.4, u);
        const y0 = -(cursor + rows / 2);
        main.forEach((x) => {
          const off = x.idx - (n - 1) / 2;
          out.slices[x.sid] = { x: lerp(0, off * (cols + 1.4), u) - auxW / 2, y: y0, z: lerp(-off * SHEET, 0, u), rows: x.rows, cols: x.cols, pad: x.pad || 0 };
        });
        aux.forEach((x) => { out.slices[x.sid] = { x: ww / 2 + 1.1 - auxW / 2, y: y0, z: 0, rows: x.rows, cols: x.cols, pad: 0 }; });
        out.layers[key] = { x: 0, y: y0, z: 0, w: ww + auxW, h: rows, depth: (n - 1) * SHEET * (1 - u) };
        cursor += rows + VGAP;
      }
    }
    const inline = !out.layers.z;
    const topOf = (a, b) => Math.max((out.layers[a] || {}).h || 0, (out.layers[b] || {}).h || 0) / 2 + 3.4;
    const rightOf = (a, b) => Math.max((out.layers[a] || {}).w || 0, (out.layers[b] || {}).w || 0) / 2 + 2.6;
    // место «висящего» блока шириной w и высотой h: над промежутком между слоями a и b (по вертикали — справа от него),
    // в фазе «Обновление» — следующим в ряду
    const hang = (a, b, w, h) => {
      if (inline) {
        if (!vert) {
          const c = { x: cursor + w / 2, y: 0 };
          cursor += w + LGAP;
          return c;
        }
        const c = { x: 0, y: -(cursor + h / 2) };
        cursor += h + VGAP;
        return c;
      }
      const la = out.layers[a];
      const lb = out.layers[b] || la;
      if (!vert) return { x: (la.x + lb.x) / 2, y: topOf(a, b) + h / 2 };
      return { x: rightOf(a, b) + w / 2, y: (la.y + lb.y) / 2 };
    };
    // ядра: фильтры рядом (по вертикали — друг под другом), каналы фильтра — стопкой (раздвинуто — рядом), b — справа
    const LK = M.byKey.k;
    if (LK) {
      const d = M.d;
      const u = sp('k');
      const gw = lerp(d.k, d.C * d.k + (d.C - 1) * 1, u) + 1.9;
      const wAll = vert ? gw : d.F * gw + (d.F - 1) * 1.2;
      const hAll = vert ? d.F * d.k + (d.F - 1) * 1.6 : d.k;
      const at = hang('x', 'z', wAll, hAll);
      LK.slices.forEach((x) => {
        const g0 = vert ? at.x - wAll / 2 : at.x - wAll / 2 + x.group * (gw + 1.2);
        const gy = vert ? at.y + hAll / 2 - d.k / 2 - x.group * (d.k + 1.6) : at.y;
        if (x.kind === 'bias') out.slices[x.sid] = { x: g0 + gw - 0.5, y: gy + (d.k - 1) / 2, z: 0, rows: 1, cols: 1, pad: 0 };
        else {
          const off = x.idx - (d.C - 1) / 2;
          const kx = lerp(g0 + d.k / 2, g0 + d.k / 2 + x.idx * (d.k + 1), u);
          out.slices[x.sid] = { x: kx, y: gy, z: lerp(-off * SHEET, 0, u), rows: x.rows, cols: x.cols, pad: 0 };
        }
      });
      out.layers.k = { x: at.x, y: at.y, z: 0, w: wAll, h: hAll, depth: (d.C - 1) * SHEET * (1 - u) };
    }
    const LW = M.byKey.w;
    if (LW) {
      const W = LW.slices[0];
      const c = LW.slices[1];
      const wAll = W.cols + (c ? 1 + 1.2 : 0);
      const at = hang('h', 'o', wAll, W.rows);
      out.slices[W.sid] = { x: at.x - wAll / 2 + W.cols / 2, y: at.y, z: 0, rows: W.rows, cols: W.cols, pad: 0 };
      if (c) out.slices[c.sid] = { x: at.x + wAll / 2 - 0.5, y: at.y, z: 0, rows: c.rows, cols: c.cols, pad: 0 };
      out.layers.w = { x: at.x, y: at.y, z: 0, w: wAll, h: W.rows, depth: 0 };
    }
    // разбор вычисления — над сетью и ближе к зрителю: ряды сверху вниз, сетки и знаки слева направо;
    // на узком экране длинный ряд переносится (знак действия остаётся в конце строки перед переносом)
    if (det) {
      const b = boundsOf(out);
      const wOf = (it) => (it.grid ? it.grid.m[0].length : it.op.length > 2 ? 2.4 : 1.2);
      const hOf = (it) => (it.grid ? it.grid.m.length : 1);
      const maxW = vert ? 10 : Infinity;
      const lines = [];
      det.rows.forEach((row, ri) => {
        let cur = [];
        let w = -0.9;
        row.forEach((it, k) => {
          const wi = wOf(it);
          if (cur.length && it.grid && w + 0.9 + wi > maxW) {
            lines.push({ items: cur, w });
            cur = [];
            w = -0.9;
          }
          cur.push({ it, ri, k, w: wi });
          w += wi + 0.9;
        });
        if (cur.length) lines.push({ items: cur, w });
      });
      lines.forEach((ln) => { ln.h = Math.max(1, ...ln.items.map((x) => hOf(x.it))); });
      const totalH = lines.reduce((a, ln) => a + ln.h + 1.8, -1.8);
      const zc = b.max[2] + 3;
      const xc = b.c[0];
      let y = b.max[1] + 3.5 + totalH;
      out.det = { x: xc, y: y - totalH / 2, z: zc, w: Math.max(...lines.map((ln) => ln.w)), h: totalH };
      lines.forEach((ln) => {
        const yc = y - ln.h / 2;
        let x = xc - ln.w / 2;
        ln.items.forEach(({ it, ri, k, w }) => {
          if (it.grid) out.slices['det/' + ri + '/' + k] = { x: x + w / 2, y: yc, z: zc, rows: it.grid.m.length, cols: it.grid.m[0].length, pad: 0 };
          else out.slices['op/' + ri + '/' + k] = { x: x + w / 2, y: yc, z: zc, rows: 1, cols: 1, pad: 0, op: true };
          x += w + 0.9;
        });
        y -= ln.h + 1.8;
      });
    }
    out.bounds = boundsOf(out);
    return out;
  }
  /** Центр клетки (r, c) среза sl. */
  const cellPos = (sl, r, c) => [sl.x + (c - (sl.cols - 1) / 2), sl.y - (r - (sl.rows - 1) / 2), sl.z];
  /** Четыре угла клетки (или прямоугольника клеток r0…r1, c0…c1) в плоскости x-y. */
  function rectCorners(sl, r0, c0, r1, c1, inset) {
    const e = inset == null ? CELL / 2 : inset;
    const a = cellPos(sl, r0, c0);
    const b = cellPos(sl, r1, c1);
    return [[a[0] - e, a[1] + e, sl.z], [b[0] + e, a[1] + e, sl.z], [b[0] + e, b[1] - e, sl.z], [a[0] - e, b[1] - e, sl.z]];
  }
  function boundsOf(out) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const sl of Object.values(out.slices)) {
      const pr = sl.pad || 0;
      for (const pt of rectCorners(sl, -pr, -pr, sl.rows - 1 + pr, sl.cols - 1 + pr, 0.5)) {
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], pt[k]);
          max[k] = Math.max(max[k], pt[k]);
        }
      }
    }
    if (!isFinite(min[0])) return { min: [0, 0, 0], max: [0, 0, 0], c: [0, 0, 0], r: 1 };
    const c = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
    const r = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2;
    return { min, max, c, r };
  }

  /* ------------------------------------------------------------------ камера */
  const FOV = 0.82;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  function eyeOf(c) {
    const cp = Math.cos(c.pitch);
    return [c.tx + c.dist * cp * Math.sin(c.yaw), c.ty + c.dist * Math.sin(c.pitch), c.tz + c.dist * cp * Math.cos(c.yaw)];
  }
  /** Базис камеры: f — взгляд, r — вправо по экрану, u — вверх. */
  function basis(c) {
    const e = eyeOf(c);
    const f = norm(minus([c.tx, c.ty, c.tz], e));
    const r = norm(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    return { e, f, r, u };
  }
  /** Перспектива: точка → {x, y, z (глубина), s (пикселей на единицу)}. */
  function projector(c, W, Hh) {
    const { e, f, r, u } = basis(c);
    const foc = (Hh / 2) / Math.tan(FOV / 2);
    return (pt) => {
      const v = minus(pt, e);
      const z = dot(v, f);
      const zz = Math.max(z, 0.05);
      return { x: W / 2 + (foc * dot(v, r)) / zz, y: Hh / 2 - (foc * dot(v, u)) / zz, z, s: foc / zz };
    };
  }
  /** Расстояние, с которого прямоугольник w × h (в плоскости экрана) помещается в кадр W × H. */
  function fitDist(w, h, W, Hh, margin) {
    const m = margin || 1.12;
    const tv = Math.tan(FOV / 2);
    const th = tv * (W / Hh);
    return Math.max((h / 2) / tv, (w / 2) / th) * m;
  }
  const PADS = { l: 12, r: 54, t: 40, b: 40 };
  /** Камера с заданным углом, которая вписывает точки pts в кадр (середина кадра — середина их проекции). */
  function fitCam(pts, yaw, pitch, W, Hh) {
    const c0 = [0, 1, 2].map((k) => (Math.min(...pts.map((q) => q[k])) + Math.max(...pts.map((q) => q[k]))) / 2);
    const cam = { tx: c0[0], ty: c0[1], tz: c0[2], yaw, pitch, dist: 1 };
    const aw = W - PADS.l - PADS.r;
    const ah = Hh - PADS.t - PADS.b;
    for (let it = 0; it < 4; it++) {
      // расстояние: двоичный поиск наименьшего, при котором всё в рамке
      let lo = 0.5;
      let hi = 4000;
      for (let k = 0; k < 40; k++) {
        cam.dist = Math.sqrt(lo * hi);
        const P = projector(cam, W, Hh);
        let ok = true;
        for (const q0 of pts) {
          const q = P(q0);
          if (q.z < 0.6 || q.x < PADS.l || q.x > W - PADS.r || q.y < PADS.t || q.y > Hh - PADS.b) {
            ok = false;
            break;
          }
        }
        if (ok) hi = cam.dist;
        else lo = cam.dist;
      }
      cam.dist = hi;
      // центрируем проекцию в доступной рамке
      const P = projector(cam, W, Hh);
      const qs = pts.map(P);
      const mx = (Math.min(...qs.map((q) => q.x)) + Math.max(...qs.map((q) => q.x))) / 2 - (PADS.l + aw / 2);
      const my = (Math.min(...qs.map((q) => q.y)) + Math.max(...qs.map((q) => q.y))) / 2 - (PADS.t + ah / 2);
      if (Math.abs(mx) < 1 && Math.abs(my) < 1) break;
      const { r, u } = basis(cam);
      const k = cam.dist / ((Hh / 2) / Math.tan(FOV / 2));
      cam.tx += (mx * r[0] - my * u[0]) * k;
      cam.ty += (mx * r[1] - my * u[1]) * k;
      cam.tz += (mx * r[2] - my * u[2]) * k;
    }
    return cam;
  }
  /** Углы всех срезов (для вписывания в кадр). */
  function cornersOf(lay, filter) {
    const pts = [];
    for (const [sid, sl] of Object.entries(lay.slices)) {
      if (filter && !filter(sid)) continue;
      const pr = sl.pad || 0;
      rectCorners(sl, -pr, -pr, sl.rows - 1 + pr, sl.cols - 1 + pr, 0.5).forEach((q) => pts.push(q));
    }
    return pts;
  }
  /** Вид «вся сеть»: под углом сверху справа — стопки карт уходят в глубину. */
  function overviewCam(lay, W, Hh, yaw, pitch) {
    const pts = cornersOf(lay, (sid) => !/^(det|op)\//.test(sid));
    // подписи слоёв над и под картами
    Object.values(lay.layers).forEach((g) => { pts.push([g.x, g.y + g.h / 2 + 1.4, g.z]); pts.push([g.x, g.y - g.h / 2 - 1.4, g.z]); });
    return fitCam(pts, yaw == null ? (W < 560 ? 0.28 : 0.36) : yaw, pitch == null ? 0.24 : pitch, W, Hh);
  }
  /** Камера почти прямо напротив прямоугольника (центр, ширина по x, высота по y). */
  function faceCam(cx, cy, cz, w, h, W, Hh, yaw, pitch) {
    const pts = [[cx - w / 2 - 0.4, cy + h / 2 + 1.6, cz], [cx + w / 2 + 0.4, cy + h / 2 + 1.6, cz], [cx - w / 2 - 0.4, cy - h / 2 - 1.4, cz], [cx + w / 2 + 0.4, cy - h / 2 - 1.4, cz]];
    return fitCam(pts, yaw == null ? 0.1 : yaw, pitch == null ? 0.08 : pitch, W, Hh);
  }

  /* ------------------------------------------------------------------ путь клетки */
  /** Предшественники клетки (что входит в её формулу) по id. */
  function preds(p, id) {
    const AA = A();
    const s = p.cnn;
    const d = AA.dims(s);
    const a = id.split(':');
    const g = a[0];
    const n = a.slice(1).map(Number);
    const out = [];
    if (g === 'z') {
      const [f, i, j] = n;
      for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const x = AA.cell(d, i, j, u, v);
        out.push(x ? idOf('x', c, x[0], x[1]) : idOf('xp', c, d.st * i + u - d.pad, d.st * j + v - d.pad));
        out.push(idOf('k', f, c, u, v));
      }
      out.push(idOf('b', f));
    } else if (g === 'a') out.push(idOf('z', ...n));
    else if (g === 'p') {
      const [f, i, j] = n;
      AA.poolCells(d, i, j).forEach(([r, q]) => out.push(idOf('a', f, r, q)));
    } else if (g === 'h') {
      const [f, i, j] = AA.unflat(d, n[0]);
      out.push(idOf(d.pool ? 'p' : 'a', f, i, j));
    } else if (g === 'o') {
      const i = n[0];
      R(d.flat).forEach((k) => { out.push(idOf('h', k)); out.push(idOf('w', i, k)); });
      out.push(idOf('c', i));
    } else if (g === 'L') R(d.nO).forEach((i) => { out.push(idOf('o', i)); out.push(idOf('y', i)); });
    return out;
  }
  /** Наследники клетки (чьи формулы её содержат). */
  function succs(p, id) {
    const AA = A();
    const s = p.cnn;
    const d = AA.dims(s);
    const a = id.split(':');
    const g = a[0];
    const n = a.slice(1).map(Number);
    const out = [];
    if (g === 'x') {
      const [c, r, q] = n;
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const x = AA.cell(d, i, j, u, v);
        if (x && x[0] === r && x[1] === q && c < d.C) out.push(idOf('z', f, i, j));
      }
    } else if (g === 'k' || g === 'b') R(d.Ho).forEach((i) => R(d.Wo).forEach((j) => out.push(idOf('z', n[0], i, j))));
    else if (g === 'z') out.push(idOf('a', ...n));
    else if (g === 'a') {
      const [f, r, q] = n;
      if (d.pool) {
        R(d.Hp).forEach((i) => R(d.Wp).forEach((j) => {
          if (AA.poolCells(d, i, j).some(([x, y]) => x === r && y === q)) out.push(idOf('p', f, i, j));
        }));
      } else out.push(idOf('h', AA.flatIdx(d, f, r, q)));
    } else if (g === 'p') out.push(idOf('h', AA.flatIdx(d, ...n)));
    else if (g === 'h' || g === 'c' || g === 'w') {
      if (g === 'h') R(d.nO).forEach((i) => out.push(idOf('o', i)));
      else out.push(idOf('o', n[0]));
    } else if (g === 'o' || g === 'y') out.push('L');
    return out;
  }
  const layerOfId = (id) => {
    const g = id.split(':')[0];
    return g === 'xp' ? 'x' : g === 'b' ? 'k' : g === 'c' ? 'w' : g === 'y' ? 'o' : g;
  };
  /**
   * Путь клетки по уровням: back — от неё назад до входа (рецептивное поле), fwd — вперёд до потерь.
   * Уровень — {layer, ids}; параметры (ядра, веса) — отдельным списком params.
   */
  function chain(p, q) {
    const self = q ? qid(q) : null;
    const res = { self, back: [], fwd: [], params: new Set(), all: new Set() };
    if (!self) return res;
    res.all.add(self);
    const isParam = (id) => /^(k|b|w|c|y):?/.test(id);
    const walk = (dir) => {
      let cur = [self];
      const seen = new Set([self]);
      const levels = [];
      for (let guard = 0; guard < 12 && cur.length; guard++) {
        const nx = new Set();
        cur.forEach((id) => (dir === 'back' ? preds(p, id) : succs(p, id)).forEach((x) => {
          // вперёд: вес, на который умножается клетка вектора h в выходе, и ответ y в потерях — тоже на пути
          if (dir === 'fwd' && /^h:/.test(id) && /^o:/.test(x)) {
            const w = idOf('w', x.split(':')[1], id.split(':')[1]);
            res.params.add(w);
            res.all.add(w);
          }
          if (dir === 'fwd' && /^o:/.test(id) && x === 'L') {
            const y = idOf('y', id.split(':')[1]);
            res.all.add(y);
          }
          if (seen.has(x)) return;
          seen.add(x);
          if (isParam(x)) res.params.add(x);
          else nx.add(x);
          res.all.add(x);
        }));
        if (!nx.size) break;
        const by = {};
        nx.forEach((x) => { (by[layerOfId(x)] = by[layerOfId(x)] || []).push(x); });
        Object.keys(by).forEach((L) => levels.push({ layer: L, ids: by[L] }));
        cur = [...nx];
      }
      return levels;
    };
    res.back = walk('back');
    res.fwd = walk('fwd');
    return res;
  }
  /** id клетки по q (как у MC.cnnViews). */
  function qid(q) {
    if (!q) return null;
    switch (q.g) {
      case 'x': return idOf('x', q.c, q.i, q.j);
      case 'k': return idOf('k', q.f, q.c, q.u, q.v);
      case 'b': return idOf('b', q.f);
      case 'z': case 'a': case 'p': return idOf(q.g, q.f, q.i, q.j);
      case 'h': return idOf('h', q.k);
      case 'w': return idOf('w', q.i, q.k);
      case 'c': case 'o': return idOf(q.g, q.i);
      case 'L': return 'L';
      default: return null;
    }
  }
  /** Срез и место клетки по id: [sid, r, c]. */
  function slot(id, d) {
    const a = id.split(':');
    const g = a[0];
    const n = a.slice(1).map(Number);
    switch (g) {
      case 'x': case 'xp': return ['x/' + n[0], n[1], n[2]];
      case 'k': return ['k/' + n[0] + '/' + n[1], n[2], n[3]];
      case 'b': return ['b/' + n[0], 0, 0];
      case 'z': case 'a': case 'p': return [g + '/' + n[0], n[1], n[2]];
      case 'h': return ['h', n[0], 0];
      case 'w': return ['w', n[0], n[1]];
      case 'c': return ['c', n[0], 0];
      case 'o': return ['o', n[0], 0];
      case 'y': return ['y', n[0], 0];
      case 'L': return ['L', 0, 0];
      default: return [null, 0, 0];
    }
  }
  /** Лучи пирамиды между соседними уровнями пути: от углов клетки (группы) к углам охвата предшественников по срезам. */
  function rays(p, ch, lay) {
    const d = A().dims(p.cnn);
    const out = [];
    const boxOf = (ids) => {
      const by = {};
      ids.forEach((id) => {
        const [sid, r, c] = slot(id, d);
        if (!sid || !lay.slices[sid]) return;
        const b = by[sid] || (by[sid] = { sid, r0: r, r1: r, c0: c, c1: c });
        b.r0 = Math.min(b.r0, r); b.r1 = Math.max(b.r1, r); b.c0 = Math.min(b.c0, c); b.c1 = Math.max(b.c1, c);
      });
      return Object.values(by);
    };
    const link = (fromIds, toIds, kind) => {
      const A0 = boxOf(fromIds);
      const B0 = boxOf(toIds);
      const dense = A0.length && B0.length && (A0[0].sid === 'h' || B0[0].sid === 'h') && (A0[0].sid === 'o' || B0[0].sid === 'o');
      if (dense) {
        // полносвязный слой — линия от каждой клетки к каждой
        fromIds.forEach((a) => toIds.forEach((b) => {
          const sa = slot(a, d);
          const sb = slot(b, d);
          if (lay.slices[sa[0]] && lay.slices[sb[0]]) out.push({ kind, a: cellPos(lay.slices[sa[0]], sa[1], sa[2]), b: cellPos(lay.slices[sb[0]], sb[1], sb[2]), ida: a, idb: b });
        }));
        return;
      }
      A0.forEach((a) => B0.forEach((b) => {
        const ca = rectCorners(lay.slices[a.sid], a.r0, a.c0, a.r1, a.c1);
        const cb = rectCorners(lay.slices[b.sid], b.r0, b.c0, b.r1, b.c1);
        for (let k = 0; k < 4; k++) out.push({ kind, a: ca[k], b: cb[k] });
      }));
    };
    let prev = [ch.self];
    ch.back.forEach((lv) => {
      if (lv.layer === 'y') return;
      link(prev, lv.ids, 'back');
      prev = lv.ids;
    });
    prev = [ch.self];
    ch.fwd.forEach((lv) => {
      link(prev, lv.ids, 'fwd');
      prev = lv.ids;
    });
    // параметры самой клетки (ядро, сдвиг, веса) — линией от середины среза к клетке
    const ss = slot(ch.self, d);
    const self = lay.slices[ss[0]] ? cellPos(lay.slices[ss[0]], ss[1], ss[2]) : null;
    if (self) {
      const seen = new Set();
      preds(p, ch.self).filter((id) => /^(k|b|w|c):/.test(id)).forEach((id) => {
        const sid = slot(id, d)[0];
        const sl = lay.slices[sid];
        if (!sl || seen.has(sid)) return;
        seen.add(sid);
        out.push({ kind: 'param', a: [sl.x, sl.y, sl.z], b: self });
      });
    }
    return out;
  }

  /* ------------------------------------------------------------------ разбор вычисления */
  /**
   * Ряды сеток и знаков. Сетка — {label, m: [[{v, show, name, src, res, term}]]}; src — id клетки сети,
   * res — результат шага (виден только после решения), term — номер произведения в terms.
   */
  function detail(p, t, phase, q, lang, known) {
    const X = TX(lang);
    const D = X.det;
    const G = coreOf();
    const AA = A();
    const s = p.cnn;
    const N = AA.names(s);
    const d = AA.dims(s);
    known = known || (() => true);
    const tt = phase === 're' ? t + 1 : t;
    const r = AA.runOf(s, tt + 1)[tt];
    const b = r.bw;
    const kK = tt > 0 ? 'uk_' + (tt - 1) : null;
    const kW = tt > 0 ? 'uf_' + (tt - 1) : null;
    const ok = (k) => !k || known(k);
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : 3);
    const cellO = (v, show, name, src, res) => ({ v, show: !!show, name, src: src || null, res: !!res });
    const g1 = (label, v, show, name, src, res) => ({ grid: { label, m: [[cellO(v, show, name, src, res)]] } });
    const op = (o) => ({ op: o });
    const rows = [];
    const terms = [];
    const keys = new Set();
    const need = (k, sh) => { if (k && !sh) keys.add(k); return sh; };
    const pl = (tex) => plain(tex);
    const T = (x) => (x ? x : 0);
    let title = '';
    const g = q.g;
    const bwOn = phase === 'bw';
    if (g === 'z' && !bwOn) {
      const okZ = need('cv_' + tt, ok('cv_' + tt));
      const okK = need(kK, ok(kK));
      title = pl(N.zT(q.f + 1, q.i + 1, q.j + 1, tt));
      let sum = 0;
      for (let c = 0; c < d.C; c++) {
        const win = [];
        const ker = [];
        const pr = [];
        for (let u = 0; u < d.k; u++) {
          win.push([]); ker.push([]); pr.push([]);
          for (let v = 0; v < d.k; v++) {
            const x = AA.cell(d, q.i, q.j, u, v);
            const xv = x ? s.x[c][x[0]][x[1]] : 0;
            const kv = r.net.K[q.f][c][u][v];
            const xn = x ? pl(N.xT(c + 1, x[0] + 1, x[1] + 1)) : X.pad;
            const kn = pl(N.kT(q.f + 1, c + 1, u + 1, v + 1, tt));
            const srcX = x ? idOf('x', c, x[0], x[1]) : idOf('xp', c, d.st * q.i + u - d.pad, d.st * q.j + v - d.pad);
            const srcK = idOf('k', q.f, c, u, v);
            win[u].push(cellO(xv, true, xn, srcX));
            ker[u].push(cellO(kv, okK, kn, srcK));
            const term = terms.length;
            terms.push({ a: xn, b: kn, av: xv, bv: kv, v: xv * kv, show: okZ, srcA: srcX, srcB: srcK, row: rows.length, at: [u, v] });
            pr[u].push(Object.assign(cellO(xv * kv, okZ, kn + '·' + xn, null, true), { term }));
            sum += xv * kv;
          }
        }
        const cs = d.C > 1 ? ' (' + X.chan(c + 1) + ')' : '';
        rows.push([{ grid: { label: D.win(cs), m: win } }, op('⊙'), { grid: { label: D.ker(cs), m: ker } }, op('='), { grid: { label: D.prod, m: pr } }]);
      }
      const okA = ok('ac_' + tt);
      rows.push([g1(D.sum, sum, okZ, 'Σ', null, true), op('+'), g1(D.b, r.net.b[q.f], okK, pl(N.bT(q.f + 1, tt)), idOf('b', q.f)), op('='),
        g1(D.z, r.fw.z[q.f][q.i][q.j], okZ, title, idOf('z', q.f, q.i, q.j), true), op('φ'), g1(D.a, r.fw.a[q.f][q.i][q.j], need('ac_' + tt, okA), pl(N.aT(q.f + 1, q.i + 1, q.j + 1, tt)), idOf('a', q.f, q.i, q.j), true)]);
    } else if ((g === 'z' || g === 'a') && bwOn) {
      const kb = 'bz_' + t;
      const okB = need(kb, ok(kb));
      const kga = d.pool ? 'bp_' + t : 'bh_' + t;
      const okG = need(kga, ok(kga));
      title = pl(N.dT(q.f + 1, q.i + 1, q.j + 1, t));
      rows.push([g1(D.dA, b.ga[q.f][q.i][q.j], okG, pl(N.dL(N.aT(q.f + 1, q.i + 1, q.j + 1), t)), idOf('a', q.f, q.i, q.j), true), op('·'),
        g1(D.phi, b.phi[q.f][q.i][q.j], okB, "φ′(" + pl(N.zT(q.f + 1, q.i + 1, q.j + 1, t)) + ')', null, true), op('='),
        g1(D.d, b.dz[q.f][q.i][q.j], okB, title, idOf('z', q.f, q.i, q.j), true)]);
      terms.push({ a: pl(N.dL(N.aT(q.f + 1, q.i + 1, q.j + 1), t)), b: 'φ′', av: b.ga[q.f][q.i][q.j], bv: b.phi[q.f][q.i][q.j], v: b.dz[q.f][q.i][q.j], show: okB && okG, srcA: idOf('a', q.f, q.i, q.j), srcB: idOf('z', q.f, q.i, q.j) });
    } else if (g === 'a') {
      const okZ = need('cv_' + tt, ok('cv_' + tt));
      const okA = need('ac_' + tt, ok('ac_' + tt));
      title = pl(N.aT(q.f + 1, q.i + 1, q.j + 1, tt));
      rows.push([g1(D.z, r.fw.z[q.f][q.i][q.j], okZ, pl(N.zT(q.f + 1, q.i + 1, q.j + 1, tt)), idOf('z', q.f, q.i, q.j), true), op('φ'), g1(D.a, r.fw.a[q.f][q.i][q.j], okA, title, idOf('a', q.f, q.i, q.j), true)]);
    } else if (g === 'p') {
      const cs = AA.poolCells(d, q.i, q.j);
      const win = [[], []];
      if (!bwOn) {
        const okA = need('ac_' + tt, ok('ac_' + tt));
        const okP = need('pl_' + tt, ok('pl_' + tt));
        const arg = r.fw.arg ? r.fw.arg[q.f][q.i][q.j] : null;
        cs.forEach(([rr, qq], k) => win[k >> 1].push(Object.assign(cellO(r.fw.a[q.f][rr][qq], okA, pl(N.aT(q.f + 1, rr + 1, qq + 1, tt)), idOf('a', q.f, rr, qq), true), { win: okP && s.pool === 'max' && arg && arg[0] === rr && arg[1] === qq })));
        title = pl(N.pT(q.f + 1, q.i + 1, q.j + 1, tt));
        rows.push([{ grid: { label: D.a, m: win } }, op(s.pool === 'max' ? 'max' : '¼Σ'), g1(D.p, r.fw.P[q.f][q.i][q.j], okP, title, idOf('p', q.f, q.i, q.j), true)]);
      } else {
        const okP = need('bh_' + t, ok('bh_' + t));
        const kbp = 'bp_' + t;
        const okB = need(kbp, ok(kbp));
        const gp = b.gP[q.f][q.i][q.j];
        const arg = r.fw.arg ? r.fw.arg[q.f][q.i][q.j] : null;
        cs.forEach(([rr, qq], k) => {
          const share = s.pool === 'max' ? (arg && arg[0] === rr && arg[1] === qq ? gp : 0) : gp / 4;
          win[k >> 1].push(cellO(share, okB, pl(N.aT(q.f + 1, rr + 1, qq + 1, t)), idOf('a', q.f, rr, qq), true));
        });
        title = pl(N.dL(N.pT(q.f + 1, q.i + 1, q.j + 1), t));
        rows.push([g1(D.gP, gp, okP, title, idOf('p', q.f, q.i, q.j), true), op('→'), { grid: { label: D.gA, m: win } }]);
      }
    } else if (g === 'h') {
      const [f, i, j] = AA.unflat(d, q.k);
      const src = d.pool ? idOf('p', f, i, j) : idOf('a', f, i, j);
      if (!bwOn) {
        const kf = d.pool ? 'pl_' + tt : 'ac_' + tt;
        const okS = need(kf, ok(kf));
        const v = r.fw.h[q.k];
        title = pl(N.hT(q.k + 1, tt));
        rows.push([g1(d.pool ? D.p : D.a, v, okS, pl(d.pool ? N.pT(f + 1, i + 1, j + 1, tt) : N.aT(f + 1, i + 1, j + 1, tt)), src, true), op('='), g1(D.h, v, okS, title, idOf('h', q.k), true)]);
      } else {
        const okO = need('o_' + t, ok('o_' + t));
        const okH = need('bh_' + t, ok('bh_' + t));
        const wcol = [];
        const dcol = [];
        const pr = [];
        R(d.nO).forEach((o) => {
          const wn = pl(N.wT(o + 1, q.k + 1, t));
          const dn = pl(N.dOT(o + 1, t));
          wcol.push([cellO(r.net.W[o][q.k], ok(kW), wn, idOf('w', o, q.k))]);
          dcol.push([cellO(b.dO[o], okO, dn, idOf('o', o), true)]);
          const term = terms.length;
          terms.push({ a: wn, b: dn, av: r.net.W[o][q.k], bv: b.dO[o], v: r.net.W[o][q.k] * b.dO[o], show: okH, srcA: idOf('w', o, q.k), srcB: idOf('o', o) });
          pr.push([Object.assign(cellO(r.net.W[o][q.k] * b.dO[o], okH, wn + '·' + dn, null, true), { term })]);
        });
        title = pl(N.dL(N.hT(q.k + 1), t));
        rows.push([{ grid: { label: D.wcol, m: wcol } }, op('⊙'), { grid: { label: D.dOv, m: dcol } }, op('='), { grid: { label: D.prod, m: pr } }, op('Σ'), g1(D.g, b.gh[q.k], okH, title, idOf('h', q.k), true)]);
      }
    } else if ((g === 'o' || g === 'w' || g === 'c') && !bwOn && phase !== 'up') {
      const i = q.i;
      const okF = need('fc_' + tt, ok('fc_' + tt));
      const kh = 'fl_' + tt;
      const kAlt = d.pool ? 'pl_' + tt : 'ac_' + tt;
      const okH = need(kh, ok(kh)) && need(kAlt, ok(kAlt));
      const okW = need(kW, ok(kW));
      const hr = [[]];
      const wr = [[]];
      const pr = [[]];
      let sum = 0;
      R(d.flat).forEach((k) => {
        const hn = pl(N.hT(k + 1, tt));
        const wn = pl(N.wT(i + 1, k + 1, tt));
        hr[0].push(cellO(r.fw.h[k], okH, hn, idOf('h', k), true));
        wr[0].push(cellO(r.net.W[i][k], okW, wn, idOf('w', i, k)));
        const term = terms.length;
        terms.push({ a: wn, b: hn, av: r.net.W[i][k], bv: r.fw.h[k], v: r.net.W[i][k] * r.fw.h[k], show: okF, srcA: idOf('w', i, k), srcB: idOf('h', k) });
        pr[0].push(Object.assign(cellO(r.net.W[i][k] * r.fw.h[k], okF, wn + '·' + hn, null, true), { term }));
        sum += r.net.W[i][k] * r.fw.h[k];
      });
      title = pl(N.oT(i + 1, tt));
      rows.push([{ grid: { label: D.w, m: wr } }, op('⊙'), { grid: { label: D.h, m: hr } }, op('='), { grid: { label: D.prod, m: pr } }]);
      const last = [g1(D.sum, sum, okF, 'Σ', null, true), op('+'), g1(D.c, r.net.c[i], okW, pl(N.cT(i + 1, tt)), idOf('c', i)), op('='), g1(D.o, r.fw.o[i], okF, title, idOf('o', i), true)];
      if (s.out !== 'id') last.push(op(s.out === 'sig' ? 'σ' : 'softmax'), g1(D.yh, r.fw.yh[i], okF, pl(N.yhT(i + 1, tt)), idOf('o', i), true));
      rows.push(last);
    } else if (g === 'o' && bwOn) {
      const okO = need('o_' + t, ok('o_' + t));
      const okF = need('fc_' + t, ok('fc_' + t));
      const i = q.i;
      title = pl(N.dOT(i + 1, t));
      const row = [g1(D.yh, r.fw.yh[i], okF, pl(N.yhT(i + 1, t)), idOf('o', i), true), op('−'), g1(D.y, s.y[i], true, pl(N.yT(i + 1)), idOf('y', i))];
      if (!b.simple) row.push(op('·'), g1('ŷ(1 − ŷ)', b.phiO[i], okF, 'ŷ(1−ŷ)', null, true));
      row.push(op('='), g1(D.dO, b.dO[i], okO, title, idOf('o', i), true));
      rows.push(row);
    } else if ((g === 'w' || g === 'c') && (bwOn || phase === 'up')) {
      const i = q.i;
      const okO = need('o_' + t, ok('o_' + t));
      const okG = need('gf_' + t, ok('gf_' + t));
      const isC = g === 'c';
      const gv = isC ? b.gc[i] : b.gW[i][q.k];
      const gn = pl(N.dL(isC ? N.cT(i + 1) : N.wT(i + 1, q.k + 1), t));
      if (isC) rows.push([g1(D.dO, b.dO[i], okO, pl(N.dOT(i + 1, t)), idOf('o', i), true), op('='), g1(D.g, gv, okG, gn, idOf('c', i), true)]);
      else {
        rows.push([g1(D.dO, b.dO[i], okO, pl(N.dOT(i + 1, t)), idOf('o', i), true), op('·'), g1(D.h, r.fw.h[q.k], true, pl(N.hT(q.k + 1, t)), idOf('h', q.k)), op('='), g1(D.g, gv, okG, gn, idOf('w', i, q.k), true)]);
        terms.push({ a: pl(N.dOT(i + 1, t)), b: pl(N.hT(q.k + 1, t)), av: b.dO[i], bv: r.fw.h[q.k], v: gv, show: okG, srcA: idOf('o', i), srcB: idOf('h', q.k) });
      }
      title = gn;
      if (phase === 'up') {
        const nx = AA.runOf(s, t + 1)[t + 1].net;
        const okU = need('uf_' + t, ok('uf_' + t));
        const old = isC ? r.net.c[i] : r.net.W[i][q.k];
        const nv = isC ? nx.c[i] : nx.W[i][q.k];
        rows.push([g1(D.old, old, ok(kW), pl(isC ? N.cT(i + 1, t) : N.wT(i + 1, q.k + 1, t)), null), op('+'), g1(D.eta, -s.eta, true, '−η'), op('·'), g1(D.g, gv, okG, gn, null, true), op('='),
          g1(D.new, nv, okU, pl(isC ? N.cT(i + 1, t + 1) : N.wT(i + 1, q.k + 1, t + 1)), isC ? idOf('c', i) : idOf('w', i, q.k), true)]);
        title = pl(isC ? N.cT(i + 1, t + 1) : N.wT(i + 1, q.k + 1, t + 1));
      }
    } else if (g === 'k' || g === 'b') {
      const isB = g === 'b';
      const kn = isB ? pl(N.bT(q.f + 1, tt)) : pl(N.kT(q.f + 1, q.c + 1, q.u + 1, q.v + 1, tt));
      if (!bwOn && phase !== 'up') {
        // элемент ядра встречается в каждом окне: пиксели под ним и произведения
        const okZ = need('cv_' + tt, ok('cv_' + tt));
        const okK = need(kK, ok(kK));
        title = kn;
        if (isB) {
          const zs = r.fw.z[q.f].map((row, i) => row.map((v, j) => cellO(v, okZ, pl(N.zT(q.f + 1, i + 1, j + 1, tt)), idOf('z', q.f, i, j), true)));
          rows.push([g1(D.b, r.net.b[q.f], okK, kn, idOf('b', q.f)), op('→'), { grid: { label: D.z, m: zs } }]);
        } else {
          const xs = [];
          const pr = [];
          R(d.Ho).forEach((i) => {
            xs.push([]); pr.push([]);
            R(d.Wo).forEach((j) => {
              const x = AA.cell(d, i, j, q.u, q.v);
              const xv = x ? s.x[q.c][x[0]][x[1]] : 0;
              const xn = x ? pl(N.xT(q.c + 1, x[0] + 1, x[1] + 1)) : X.pad;
              const srcX = x ? idOf('x', q.c, x[0], x[1]) : idOf('xp', q.c, d.st * i + q.u - d.pad, d.st * j + q.v - d.pad);
              xs[i].push(cellO(xv, true, xn, srcX));
              const term = terms.length;
              terms.push({ a: kn, b: xn, av: r.net.K[q.f][q.c][q.u][q.v], bv: xv, v: r.net.K[q.f][q.c][q.u][q.v] * xv, show: okZ, srcA: idOf('k', q.f, q.c, q.u, q.v), srcB: srcX });
              pr[i].push(Object.assign(cellO(r.net.K[q.f][q.c][q.u][q.v] * xv, okZ, kn + '·' + xn, null, true), { term }));
            });
          });
          rows.push([g1(D.ker(''), r.net.K[q.f][q.c][q.u][q.v], okK, kn, idOf('k', q.f, q.c, q.u, q.v)), op('·'), { grid: { label: D.xs, m: xs } }, op('='), { grid: { label: D.prod, m: pr } }]);
        }
      } else {
        const okD = need('bz_' + t, ok('bz_' + t));
        const okG = need('gk_' + t, ok('gk_' + t));
        const gv = isB ? b.gb[q.f] : b.gK[q.f][q.c][q.u][q.v];
        const gn = pl(N.dL(isB ? N.bT(q.f + 1) : N.kT(q.f + 1, q.c + 1, q.u + 1, q.v + 1), t));
        const dm = b.dz[q.f].map((row, i) => row.map((v, j) => cellO(v, okD, pl(N.dT(q.f + 1, i + 1, j + 1, t)), idOf('z', q.f, i, j), true)));
        if (isB) rows.push([{ grid: { label: D.dmap, m: dm } }, op('Σ'), g1(D.g, gv, okG, gn, idOf('b', q.f), true)]);
        else {
          const xs = [];
          const pr = [];
          R(d.Ho).forEach((i) => {
            xs.push([]); pr.push([]);
            R(d.Wo).forEach((j) => {
              const x = AA.cell(d, i, j, q.u, q.v);
              const xv = x ? s.x[q.c][x[0]][x[1]] : 0;
              const xn = x ? pl(N.xT(q.c + 1, x[0] + 1, x[1] + 1)) : X.pad;
              const srcX = x ? idOf('x', q.c, x[0], x[1]) : idOf('xp', q.c, d.st * i + q.u - d.pad, d.st * j + q.v - d.pad);
              xs[i].push(cellO(xv, true, xn, srcX));
              const dv = b.dz[q.f][i][j];
              const term = terms.length;
              terms.push({ a: pl(N.dT(q.f + 1, i + 1, j + 1, t)), b: xn, av: dv, bv: xv, v: dv * xv, show: okG, srcA: idOf('z', q.f, i, j), srcB: srcX });
              pr[i].push(Object.assign(cellO(dv * xv, okG, pl(N.dT(q.f + 1, i + 1, j + 1, t)) + '·' + xn, null, true), { term }));
            });
          });
          rows.push([{ grid: { label: D.dmap, m: dm } }, op('⊙'), { grid: { label: D.xs, m: xs } }, op('='), { grid: { label: D.prod, m: pr } }, op('Σ'), g1(D.g, gv, okG, gn, idOf('k', q.f, q.c, q.u, q.v), true)]);
        }
        title = gn;
        if (phase === 'up') {
          const nx = AA.runOf(s, t + 1)[t + 1].net;
          const okU = need('uk_' + t, ok('uk_' + t));
          const old = isB ? r.net.b[q.f] : r.net.K[q.f][q.c][q.u][q.v];
          const nv = isB ? nx.b[q.f] : nx.K[q.f][q.c][q.u][q.v];
          const nn = pl(isB ? N.bT(q.f + 1, t + 1) : N.kT(q.f + 1, q.c + 1, q.u + 1, q.v + 1, t + 1));
          rows.push([g1(D.old, old, ok(kK), kn, null), op('+'), g1(D.eta, -s.eta, true, '−η'), op('·'), g1(D.g, gv, okG, gn, null, true), op('='), g1(D.new, nv, okU, nn, isB ? idOf('b', q.f) : idOf('k', q.f, q.c, q.u, q.v), true)]);
          title = nn;
        }
      }
    } else if (g === 'x') {
      title = pl(N.xT(q.c + 1, q.i + 1, q.j + 1));
      const cov = [];
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const x = AA.cell(d, i, j, u, v);
        if (x && x[0] === q.i && x[1] === q.j) cov.push({ f, i, j, u, v });
      }
      if (cov.length) {
        if (bwOn && s.gx) {
          const okD = need('bz_' + t, ok('bz_' + t));
          const okG = need('gx_' + t, ok('gx_' + t));
          const dr = [[]];
          const kr = [[]];
          const pr = [[]];
          cov.forEach((m) => {
            const dn = pl(N.dT(m.f + 1, m.i + 1, m.j + 1, t));
            const kn = pl(N.kT(m.f + 1, q.c + 1, m.u + 1, m.v + 1, t));
            const dv = b.dz[m.f][m.i][m.j];
            const kv = r.net.K[m.f][q.c][m.u][m.v];
            dr[0].push(cellO(dv, okD, dn, idOf('z', m.f, m.i, m.j), true));
            kr[0].push(cellO(kv, ok(kK), kn, idOf('k', m.f, q.c, m.u, m.v)));
            const term = terms.length;
            terms.push({ a: dn, b: kn, av: dv, bv: kv, v: dv * kv, show: okG, srcA: idOf('z', m.f, m.i, m.j), srcB: idOf('k', m.f, q.c, m.u, m.v) });
            pr[0].push(Object.assign(cellO(dv * kv, okG, dn + '·' + kn, null, true), { term }));
          });
          title = pl(N.dL(N.xT(q.c + 1, q.i + 1, q.j + 1), t));
          rows.push([{ grid: { label: D.d, m: dr } }, op('⊙'), { grid: { label: D.ks, m: kr } }, op('='), { grid: { label: D.prod, m: pr } }, op('Σ'), g1(D.g, b.gX[q.c][q.i][q.j], okG, title, idOf('x', q.c, q.i, q.j), true)]);
        } else {
          // пиксель в окнах: элементы ядра, которые на него ложатся, и клетки свёртки
          const okK = need(kK, ok(kK));
          const okZ = need('cv_' + tt, ok('cv_' + tt));
          const kr = [[]];
          const zr = [[]];
          cov.forEach((m) => {
            kr[0].push(cellO(r.net.K[m.f][q.c][m.u][m.v], okK, pl(N.kT(m.f + 1, q.c + 1, m.u + 1, m.v + 1, tt)), idOf('k', m.f, q.c, m.u, m.v)));
            zr[0].push(cellO(r.fw.z[m.f][m.i][m.j], okZ, pl(N.zT(m.f + 1, m.i + 1, m.j + 1, tt)), idOf('z', m.f, m.i, m.j), true));
          });
          rows.push([g1('x', s.x[q.c][q.i][q.j], true, title, idOf('x', q.c, q.i, q.j)), op('·'), { grid: { label: D.ks, m: kr } }, op('→'), { grid: { label: D.z, m: zr } }]);
        }
      }
    } else if (g === 'L') {
      const okL = need('loss_' + tt, ok('loss_' + tt));
      const okF = need('fc_' + tt, ok('fc_' + tt));
      title = pl(N.LT(tt));
      const yh = [];
      const yy = [];
      R(d.nO).forEach((i) => {
        yh.push([cellO(r.fw.yh[i], okF, pl(N.yhT(i + 1, tt)), idOf('o', i), true)]);
        yy.push([cellO(s.y[i], true, pl(N.yT(i + 1)), idOf('y', i))]);
      });
      rows.push([{ grid: { label: D.yh, m: yh } }, op(s.loss === 'mse' ? '½Σ(ŷ − y)²' : s.loss === 'bce' ? 'BCE' : 'CE'), { grid: { label: D.y, m: yy } }, op('='), g1(D.L, r.L, okL, title, 'L', true)]);
    }
    if (!rows.length) return null;
    return { title, rows, terms, keys: [...keys].filter(Boolean), fmt };
  }

  /* ------------------------------------------------------------------ проход по слоям */
  /** Шаги анимации: {key, label, dur, detail, ids: [клетки], sel: id выделенной}. */
  function passStages(p, t, phase, lang) {
    const X = TX(lang);
    const S = X.stage;
    const AA = A();
    const s = p.cnn;
    const d = AA.dims(s);
    const N = AA.names(s);
    const tt = phase === 're' ? t + 1 : t;
    const out = [];
    // grp — операция шага (камера «Прохода» держится, пока операция та же); win — окно входа под скользящей рамкой
    const grpOf = (key) => (/^cv/.test(key) ? 'conv' : /^pl/.test(key) ? 'pool' : /^fc/.test(key) ? 'fc' : /^gk/.test(key) ? 'gk' : /^gb/.test(key) ? 'gb' : key);
    const st = (key, label, detail, ids, sel, dur) => {
      const grp = grpOf(key);
      const win = grp === 'conv' ? ids.filter((x) => /^(x|xp):/.test(x)) : grp === 'pool' ? ids.filter((x) => /^a:/.test(x)) : null;
      out.push({ key, label, detail, ids, sel: sel || null, dur: dur || 1.2, grp, win });
    };
    const all = (g, n1, n2, n3) => {
      const ids = [];
      R(n1).forEach((f) => R(n2).forEach((i) => R(n3).forEach((j) => ids.push(idOf(g, f, i, j)))));
      return ids;
    };
    if (phase === 'fw' || phase === 're') {
      R(d.F).forEach((f) => R(d.Ho).forEach((i) => R(d.Wo).forEach((j) => {
        const id = idOf('z', f, i, j);
        const nm = plain(N.zT(f + 1, i + 1, j + 1, tt));
        st('cv' + id, nm, S.conv(nm), [id, ...preds(p, id)], id, 1.1);
      })));
      st('act', 'A', S.act, all('a', d.F, d.Ho, d.Wo), null, 1.2);
      if (d.pool) {
        R(d.F).forEach((f) => R(d.Hp).forEach((i) => R(d.Wp).forEach((j) => {
          const id = idOf('p', f, i, j);
          const nm = plain(N.pT(f + 1, i + 1, j + 1, tt));
          st('pl' + id, nm, S.pool(nm), [id, ...preds(p, id)], id, 1);
        })));
      }
      st('flat', 'h', S.flat, R(d.flat).map((k) => idOf('h', k)).concat(d.pool ? all('p', d.F, d.Hp, d.Wp) : all('a', d.F, d.Ho, d.Wo)), null, 1.3);
      R(d.nO).forEach((i) => {
        const id = idOf('o', i);
        const nm = plain(N.oT(i + 1, tt));
        st('fc' + id, nm, S.fc(nm), [id, ...preds(p, id)], id, 1.2);
      });
      st('loss', 'L', S.loss, ['L', ...preds(p, 'L')], 'L', 1.2);
    } else if (phase === 'bw') {
      st('bo', 'δ°', S.bo, R(d.nO).map((i) => idOf('o', i)).concat(['L']), null, 1.2);
      st('bgw', '∂W', S.bgw, R(d.nO).flatMap((i) => R(d.flat).map((k) => idOf('w', i, k))).concat(R(d.nO).map((i) => idOf('c', i))), null, 1.2);
      st('bh', '∂h', S.bh, R(d.flat).map((k) => idOf('h', k)).concat(d.pool ? all('p', d.F, d.Hp, d.Wp) : all('a', d.F, d.Ho, d.Wo)), null, 1.3);
      if (d.pool) st('bp', '∂A', S.bp, all('a', d.F, d.Ho, d.Wo).concat(all('p', d.F, d.Hp, d.Wp)), null, 1.2);
      st('bz', 'δ', S.bz, all('z', d.F, d.Ho, d.Wo).concat(all('a', d.F, d.Ho, d.Wo)), null, 1.2);
      R(d.F).forEach((f) => R(d.C).forEach((c) => R(d.k).forEach((u) => R(d.k).forEach((v) => {
        const id = idOf('k', f, c, u, v);
        const nm = plain(N.dL(N.kT(f + 1, c + 1, u + 1, v + 1), t));
        const ids = [id];
        R(d.Ho).forEach((i) => R(d.Wo).forEach((j) => {
          ids.push(idOf('z', f, i, j));
          const x = AA.cell(d, i, j, u, v);
          if (x) ids.push(idOf('x', c, x[0], x[1]));
        }));
        st('gk' + id, nm, S.bk(nm), ids, id, 0.9);
      }))));
      R(d.F).forEach((f) => {
        const id = idOf('b', f);
        const nm = plain(N.dL(N.bT(f + 1), t));
        st('gb' + id, nm, S.bb(nm), [id, ...all('z', 1, d.Ho, d.Wo).map((x) => x.replace(/^z:0/, 'z:' + f))], id, 0.9);
      });
      if (s.gx) st('gx', '∂X', S.bx, R(d.C).flatMap((c) => R(d.H).flatMap((i) => R(d.Wd).map((j) => idOf('x', c, i, j)))), null, 1.3);
    } else {
      st('up', 'θ', S.up, R(d.F).flatMap((f) => R(d.C).flatMap((c) => R(d.k).flatMap((u) => R(d.k).map((v) => idOf('k', f, c, u, v))))).concat(R(d.F).map((f) => idOf('b', f)), R(d.nO).flatMap((i) => R(d.flat).map((k) => idOf('w', i, k))), R(d.nO).map((i) => idOf('c', i))), null, 1.5);
    }
    return out;
  }

  /* ------------------------------------------------------------------ обзор: формы и параметры */
  function overview(p, lang) {
    const X = TX(lang);
    const AA = A();
    const s = p.cnn;
    const d = AA.dims(s);
    const sh = (...a) => a.join('×');
    const rows = [];
    rows.push({ key: 'x', shape: sh(d.C, d.H, d.Wd), params: 0 });
    rows.push({ key: 'k', shape: sh(d.F, d.C, d.k, d.k) + ' + ' + d.F, params: d.F * d.C * d.k * d.k + d.F });
    rows.push({ key: 'z', shape: sh(d.F, d.Ho, d.Wo), params: 0 });
    rows.push({ key: 'a', shape: sh(d.F, d.Ho, d.Wo), params: 0 });
    if (d.pool) rows.push({ key: 'p', shape: sh(d.F, d.Hp, d.Wp), params: 0 });
    rows.push({ key: 'h', shape: String(d.flat), params: 0 });
    rows.push({ key: 'w', shape: sh(d.nO, d.flat) + ' + ' + d.nO, params: d.nO * d.flat + d.nO });
    rows.push({ key: 'o', shape: String(d.nO), params: 0 });
    rows.push({ key: 'L', shape: '1', params: 0 });
    rows.forEach((r) => { r.title = X.L[r.key]; });
    // рецептивное поле средней клетки последней карты (пиксели входа без отступа)
    const mid = (n) => Math.floor((n - 1) / 2);
    const last = d.pool ? { g: 'p', f: 0, i: mid(d.Hp), j: mid(d.Wp) } : { g: 'a', f: 0, i: mid(d.Ho), j: mid(d.Wo) };
    const ch = chain(p, last);
    const xs = [];
    ch.back.forEach((lv) => { if (lv.layer === 'x') lv.ids.filter((id) => id.startsWith('x:')).forEach((id) => xs.push(id.split(':').slice(2).map(Number))); });
    const rr = xs.length ? Math.max(...xs.map((x) => x[0])) - Math.min(...xs.map((x) => x[0])) + 1 : 0;
    const rc = xs.length ? Math.max(...xs.map((x) => x[1])) - Math.min(...xs.map((x) => x[1])) + 1 : 0;
    return { rows, total: rows.reduce((a, r) => a + r.params, 0), rf: [rr, rc] };
  }

  /* ------------------------------------------------------------------ операции между слоями */
  const ACTN = { relu: 'ReLU', sig: 'σ', tanh: 'tanh', id: 'id' };
  /**
   * Подписи переходов между соседними слоями: {a, b, main, sub, from, to} — стрелка от слоя к слою (в обратном проходе —
   * против хода сети), в мировых координатах раскладки lay. В фазе «Обновление» переходов нет.
   */
  function transitions(M, lay, lang, vert) {
    const O = TX(lang).op;
    const s = M.s;
    const d = M.d;
    if (M.phase === 'up') return [];
    const bw = M.phase === 'bw';
    const keys = MAIN.filter((k) => M.byKey[k] && lay.layers[k]);
    const out = [];
    for (let n = 0; n + 1 < keys.length; n++) {
      const a = keys[n];
      const b = keys[n + 1];
      const pair = a + b;
      let main = '';
      let sub = '';
      if (pair === 'xz') {
        main = bw ? O.bConv : O.conv(d.k);
        sub = bw ? (s.gx ? O.bConvX : '') : O.convSub(d.st, d.pad);
      } else if (pair === 'za') main = bw ? O.bAct : 'φ = ' + (ACTN[s.act] || s.act);
      else if (pair === 'ap') main = bw ? O.bPool[s.pool] : O.pool[s.pool];
      else if (pair === 'ph' || pair === 'ah') main = bw ? O.bFlat : O.flat;
      else if (pair === 'ho') {
        main = bw ? O.bFc : O.fc;
        if (!bw && s.out !== 'id') sub = '→ ' + (s.out === 'sig' ? 'σ' : 'softmax');
      } else if (pair === 'oL') {
        main = bw ? 'δ°' : (s.loss || 'mse').toUpperCase();
        if (bw) sub = '∂L/∂o';
      }
      const A0 = lay.layers[a];
      const B0 = lay.layers[b];
      let from;
      let to;
      if (!vert) {
        from = [A0.x + A0.w / 2 + 0.45, 0, 0];
        to = [B0.x - B0.w / 2 - 0.45, 0, 0];
      } else {
        from = [0, A0.y - A0.h / 2 - 0.4, 0];
        to = [0, B0.y + B0.h / 2 + 2.3, 0];
      }
      if (bw) [from, to] = [to, from];
      out.push({ a, b, main, sub, from, to });
    }
    return out;
  }
  /** Где клетка: «Свёртка Z · фильтр 1 · строка 2, столбец 3». */
  function whereOf(id, d, lang) {
    const X = TX(lang);
    const a = String(id).split(':');
    const g = a[0];
    const n = a.slice(1).map(Number);
    const rc = (i, j) => X.row + ' ' + (i + 1) + ', ' + X.col + ' ' + (j + 1);
    let parts = [];
    if (g === 'x') parts = [X.L.x, d.C > 1 ? X.chan(n[0] + 1) : '', rc(n[1], n[2])];
    else if (g === 'xp') parts = [X.L.x, X.pad];
    else if (g === 'k') parts = [X.L.k, d.F > 1 ? X.filt(n[0] + 1) : '', d.C > 1 ? X.chan(n[1] + 1) : '', rc(n[2], n[3])];
    else if (g === 'b') parts = [X.L.k, d.F > 1 ? X.filt(n[0] + 1) : '', 'b'];
    else if (g === 'z' || g === 'a' || g === 'p') parts = [X.L[g], d.F > 1 ? X.filt(n[0] + 1) : '', rc(n[1], n[2])];
    else if (g === 'h') parts = [X.L.h, X.pos(n[0] + 1)];
    else if (g === 'w') parts = [X.L.w, rc(n[0], n[1])];
    else if (g === 'c') parts = [X.L.w, 'c', X.pos(n[0] + 1)];
    else if (g === 'o') parts = [X.L.o, X.pos(n[0] + 1)];
    else if (g === 'y') parts = [X.yLab, X.pos(n[0] + 1)];
    else if (g === 'L') parts = [X.L.L];
    return parts.filter(Boolean).join(' · ');
  }
  /** Гистограмма: не больше nb столбцов равной ширины от наименьшего до наибольшего. */
  function hist(vals, nb) {
    const v = (vals || []).filter(Number.isFinite);
    if (!v.length) return null;
    let lo = Math.min(...v);
    let hi = Math.max(...v);
    if (hi - lo < 1e-12) {
      lo -= 0.5;
      hi += 0.5;
    }
    const n = Math.max(1, Math.min(nb || 10, new Set(v).size > 1 ? v.length : 1));
    const bins = R(n).map((k) => ({ a: lo + ((hi - lo) * k) / n, b: lo + ((hi - lo) * (k + 1)) / n, n: 0 }));
    v.forEach((x) => { bins[Math.min(n - 1, Math.floor(((x - lo) / (hi - lo)) * n))].n++; });
    return { lo, hi, bins, total: v.length };
  }
  /**
   * Пол под сетью (на узком экране, где слои идут сверху вниз, — стена за ней): линии сетки с прозрачностью к краям
   * и тени слоёв. {axis, at, lines: [{a, b, op}], shadows: [{key, pts}]}.
   */
  function floorOf(lay, vert) {
    const pts = cornersOf(lay, (sid) => !/^(det|op)\//.test(sid));
    if (!pts.length) return null;
    const mn = [0, 1, 2].map((k) => Math.min(...pts.map((q) => q[k])));
    const mx = [0, 1, 2].map((k) => Math.max(...pts.map((q) => q[k])));
    const lines = [];
    const shadows = [];
    const STEP = 2;
    const fl = (v) => Math.floor(v / STEP) * STEP;
    const ce = (v) => Math.ceil(v / STEP) * STEP;
    const fade = (t) => Math.max(0, 0.9 * (1 - t * t));
    if (!vert) {
      const y = mn[1] - 1.8;
      const x0 = fl(mn[0] - 3);
      const x1 = ce(mx[0] + 3);
      const z0 = fl(mn[2] - THK - 4);
      const z1 = ce(mx[2] + 4);
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      for (let x = x0; x <= x1 + 1e-9; x += STEP) lines.push({ a: [x, y, z0], b: [x, y, z1], op: fade((x - cx) / ((x1 - x0) / 2 + 1)) });
      for (let z = z0; z <= z1 + 1e-9; z += STEP) lines.push({ a: [x0, y, z], b: [x1, y, z], op: fade((z - cz) / ((z1 - z0) / 2 + 1)) });
      for (const [key, L] of Object.entries(lay.layers)) {
        const hw = L.w / 2 + 0.3;
        const zf = L.z + (L.depth || 0) / 2 + 0.4;
        const zb = L.z - (L.depth || 0) / 2 - THK - 0.4;
        shadows.push({ key, pts: [[L.x - hw, y, zf], [L.x + hw, y, zf], [L.x + hw, y, zb], [L.x - hw, y, zb]] });
      }
      return { axis: 1, at: y, lines, shadows };
    }
    const z = mn[2] - THK - 2;
    const x0 = fl(mn[0] - 3);
    const x1 = ce(mx[0] + 3);
    const y0 = fl(mn[1] - 3);
    const y1 = ce(mx[1] + 3);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    for (let x = x0; x <= x1 + 1e-9; x += STEP) lines.push({ a: [x, y0, z], b: [x, y1, z], op: fade((x - cx) / ((x1 - x0) / 2 + 1)) });
    for (let y = y0; y <= y1 + 1e-9; y += STEP) lines.push({ a: [x0, y, z], b: [x1, y, z], op: fade((y - cy) / ((y1 - y0) / 2 + 1)) });
    for (const [key, L] of Object.entries(lay.layers)) {
      const hw = L.w / 2 + 0.3;
      const hh = L.h / 2 + 0.3;
      shadows.push({ key, pts: [[L.x - hw, L.y + hh, z], [L.x + hw, L.y + hh, z], [L.x + hw, L.y - hh, z], [L.x - hw, L.y - hh, z]] });
    }
    return { axis: 2, at: z, lines, shadows };
  }

  /* ================================================================== интерфейс */
  function mount(p, o = {}) {
    if (!root.document || !p || p.kind !== 'cnn' || o.exam) return null;
    const H = (...a) => MC.h(...a);
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const AA = A();
    const s = p.cnn;
    const d = AA.dims(s);
    const NS = 'http://www.w3.org/2000/svg';
    const SV = (tag, attrs) => {
      const e = root.document.createElementNS(NS, tag);
      if (attrs) for (const k of Object.keys(attrs)) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
      return e;
    };
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const pref = Object.assign({ open: true, numbers: true, links: false, spread: false, phase: 'fw', view: 'iso' }, MC.storage.get('cnn-3d', {}) || {});
    if (!['iso', 'front'].includes(pref.view)) pref.view = 'iso';
    const save = () => MC.storage.set('cnn-3d', pref);
    const U = () => Math.max(1, G.updatesOf(p));
    const st = { phase: PHASES.includes(pref.phase) ? pref.phase : 'fw', t: 0, focus: null, sel: null, det: false, term: null, upto: null, pass: null, win: null };
    // «Глубже»: стек прежних состояний (клетка, разбор, множитель), чтобы вернуться назад
    const trail = [];
    let M = null;
    let lay = null;
    let DET = null;
    let CH = null;
    let cam = null;
    let camHome = null;
    let spread = {};
    let spreadT = {};
    let anim = null;
    let floor = null;
    let built = false;
    let armed = false;
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : 3);

    /* ---- разметка */
    const el = H('details', { class: 'nn-sheet cn-3d' });
    if (pref.open) el.open = true;
    const sum = H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title));
    const intro = H('p', { class: 'cn-3d-intro' }, MC.fig.rich(X.intro));
    const phaseSeg = H('div', { class: 'tr-seg c3-phase', role: 'radiogroup', 'aria-label': X.phase.fw });
    const iterSeg = H('div', { class: 'tr-seg c3-iter', role: 'radiogroup', 'aria-label': X.iter });
    const tog = (key, label, icon) => {
      const b = H('button', { type: 'button', class: 'c3-tog', 'aria-pressed': String(!!pref[key]) }, MC.ui.icon(icon), label);
      b.addEventListener('click', () => {
        pref[key] = !pref[key];
        b.setAttribute('aria-pressed', String(pref[key]));
        save();
        rebuild();
        if (key === 'spread') {
          retarget();
          fitHome();
          flyTo(camFor());
        }
      });
      return b;
    };
    const numB = tog('numbers', X.btn.numbers, 'eye');
    const linkB = tog('links', X.btn.links, 'links');
    const sprB = tog('spread', X.btn.spread, 'level');
    const passB = H('button', { type: 'button', class: 'c3-tog', 'aria-pressed': 'false' }, MC.ui.icon('play'), X.btn.pass);
    const bar = H('div', { class: 'nn-sheet-bar c3-bar' }, phaseSeg, iterSeg, H('div', { class: 'c3-togs' }, numB, linkB, sprB, passB));
    const crumbs = H('nav', { class: 'c3-crumbs', 'aria-label': X.level });
    const chips = H('div', { class: 'c3-chips', role: 'toolbar', 'aria-label': X.layersLbl });
    const svg = SV('svg', { class: 'c3-svg', role: 'img', 'aria-label': X.title, tabindex: '0', focusable: 'true' });
    const gFloor = SV('g', { class: 'c3-floor', 'aria-hidden': 'true' });
    const gTr = SV('g', { class: 'c3-trs', 'aria-hidden': 'true' });
    const gScene = SV('g', { class: 'c3-scene' });
    const gRays = SV('g', { class: 'c3-rays' });
    const gWin = SV('g', { class: 'c3-wins', 'aria-hidden': 'true' });
    const gLab = SV('g', { class: 'c3-labs' });
    svg.append(gFloor, gTr, gScene, gRays, gWin, gLab);
    const tip = H('div', { class: 'c3-tip', hidden: true });
    const hint = H('div', { class: 'c3-hint', hidden: true }, X.wheel);
    const ib = (icon, label, fn) => {
      const b = H('button', { type: 'button', class: 'icon-btn c3-ib', title: label, 'aria-label': label }, MC.ui.icon(icon));
      b.addEventListener('click', fn);
      return b;
    };
    const lvl = H('div', { class: 'c3-lvl', 'aria-live': 'polite' });
    const zoomBox = H('div', { class: 'c3-zoom' }, ib('plus', X.btn.zin, () => zoom(1 / 1.3)), ib('minus', X.btn.zout, () => zoom(1.3)), ib('reset', X.btn.reset, () => goTo(0)), ib('up', X.btn.up, () => levelUp()));
    // готовые виды камеры
    const views = H('div', { class: 'c3-views', role: 'radiogroup', 'aria-label': X.view.lbl });
    const drawViews = () => views.replaceChildren(...['iso', 'front'].map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(pref.view === k) }, X.view[k]);
      b.addEventListener('click', () => {
        pref.view = k;
        save();
        drawViews();
        fitHome();
        flyTo(st.pass ? passCam() || camFor() : camFor());
      });
      return b;
    }));
    drawViews();
    // шкала цвета: знак — оттенок, величина — насыщенность; «?» — нерешённый шаг
    const legend = H('div', { class: 'c3-legend', 'aria-hidden': 'true' });
    const stage = H('div', { class: 'c3-stage' }, svg, lvl, zoomBox, tip, hint, legend, views);
    const passBox = H('div', { class: 'c3-pass', hidden: true });
    const stepBox = H('div', { class: 'c3-pass c3-steps', hidden: true });
    const panel = H('div', { class: 'c3-panel', 'aria-live': 'polite' });
    const keysP = H('p', { class: 'c3-keys' }, X.keys + ' ' + X.unknown);
    const box = H('div', { class: 'c3-box' }, bar, crumbs, chips, stage, passBox, stepBox, panel, keysP);
    el.append(sum, H('div', { class: 'nn-sheet-in' }, intro, box));
    const fs = MC.anim && MC.anim.fullscreen ? MC.anim.fullscreen(box, { onchange: () => { size(); fitHome(); if (anim) root.cancelAnimationFrame(anim); anim = null; spread = Object.assign({}, spreadT); relayout(); cam = passCam() || camFor(); paint(); } }) : null;
    if (fs) bar.append(fs.button);

    /* ---- данные */
    const known = () => V().knownFn(p, o.mode, lang);
    const levelOf = () => (st.term != null ? 4 : st.det ? 3 : st.sel ? 2 : st.focus ? 1 : 0);
    let W = 720;
    let vert = false;
    let Hh = 480;
    function size() {
      const r = stage.getBoundingClientRect();
      W = Math.max(280, Math.round(r.width || stage.clientWidth || 720));
      Hh = Math.max(260, Math.round(r.height || stage.clientHeight || 480));
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
      svg.setAttribute('width', W);
      svg.setAttribute('height', Hh);
      // узкий экран: слои сверху вниз
      vert = W < 560;
    }
    function retarget() {
      spreadT = {};
      MAIN.concat(['k', 'w']).forEach((k) => { spreadT[k] = pref.spread || st.focus === k ? 1 : 0; });
    }
    function relayout() {
      lay = layout(M, spread, st.det ? DET : null, vert);
      floor = floorOf(lay, vert);
    }
    // углы камеры: «3D» — свои для каждого уровня, «Спереди» — один на всех уровнях, кроме разбора
    const ANG = { front: [0, 0] };
    const angOf = (yaw, pitch) => ANG[pref.view] || [yaw, pitch];
    function fitHome() {
      if (!M) return;
      const full = layout(M, spreadT, null, vert);
      const [yw, pt] = angOf(W < 560 ? 0.28 : 0.36, 0.24);
      camHome = overviewCam(full, W, Hh, yw, pt);
    }
    const cornersAll = (sl, e) => {
      const pr = sl.pad || 0;
      return rectCorners(sl, -pr, -pr, sl.rows - 1 + pr, sl.cols - 1 + pr, e == null ? 0.5 : e);
    };
    /** Клетка: её карта и соседи по формулам (из чего считается и куда идёт) — в одном кадре. */
    function cellCam() {
      const full = layout(M, spreadT, null, vert);
      const id = st.sel ? qid(st.sel) : null;
      if (!id) return null;
      const pts = [];
      const sl0 = full.slices[slot(id, d)[0]];
      if (sl0) cornersAll(sl0).forEach((q) => pts.push(q));
      preds(p, id).concat(succs(p, id)).forEach((x) => {
        const [sid, r, c] = slot(x, d);
        if (full.slices[sid]) rectCorners(full.slices[sid], r, c, r, c, 0.6).forEach((q) => pts.push(q));
      });
      if (!pts.length) return null;
      const [yw, pt] = angOf(W < 560 ? 0.24 : 0.32, 0.22);
      return fitCam(pts, yw, pt, W, Hh);
    }
    /** Камера уровня: сеть — вид под углом, слой — напротив него, клетка — с соседями, разбор — напротив разбора. */
    function camFor() {
      const full = layout(M, spreadT, st.det ? DET : null, vert);
      if (st.det && full.det && st.term != null && DET && DET.terms[st.term]) {
        // множитель: разбор и срезы сети, где лежат множители всех произведений, — кадр один на весь разбор,
        // поэтому при переходе от произведения к произведению (и «Пошагово») камера стоит
        const pts = cornersOf(full, (sid) => /^(det|op)\//.test(sid));
        const sids = new Set();
        DET.terms.forEach((tm) => [tm.srcA, tm.srcB].forEach((id) => {
          const sid = id ? slot(id, d)[0] : null;
          if (sid && full.slices[sid]) sids.add(sid);
        }));
        sids.forEach((sid) => cornersAll(full.slices[sid]).forEach((q) => pts.push(q)));
        return fitCam(pts, 0.3, 0.26, W, Hh);
      }
      if (st.det && full.det) return faceCam(full.det.x, full.det.y, full.det.z, full.det.w, full.det.h, W, Hh);
      if (st.sel) {
        const c = cellCam();
        if (c) return c;
      }
      if (st.focus && full.layers[st.focus]) {
        const L = full.layers[st.focus];
        const [yw, pt] = angOf(0.1, 0.08);
        return faceCam(L.x, L.y, L.z, L.w, L.h, W, Hh, yw, pt);
      }
      return camHome || overviewCam(full, W, Hh);
    }
    /**
     * «Проход по слоям»: камера вписывает все клетки операции текущего шага (свёртка — вход, ядра и карта Z целиком),
     * поэтому, пока окно скользит по входу, камера стоит; летит — только когда начинается другая операция.
     */
    const grpCams = {};
    function passCam() {
      if (!st.pass || !lay) return null;
      const g = [st.pass.grp || '', W, Hh, vert, pref.view, pref.spread, st.phase, st.t].join('|');
      if (grpCams[g]) return grpCams[g];
      const full = layout(M, spreadT, null, vert);
      const sids = new Set();
      (st.pass.all || st.pass.ids).forEach((id) => {
        const sid = slot(id, d)[0];
        if (full.slices[sid]) sids.add(sid);
      });
      const pts = [];
      sids.forEach((sid) => cornersAll(full.slices[sid], 0.7).forEach((q) => pts.push(q)));
      if (!pts.length) return null;
      const [yw, pt] = angOf(W < 560 ? 0.22 : 0.3, 0.2);
      grpCams[g] = fitCam(pts, yw, pt, W, Hh);
      return grpCams[g];
    }
    function flyTo(target) {
      const from = Object.assign({}, cam || target);
      const sp0 = Object.assign({}, spread);
      const t0 = root.performance ? root.performance.now() : Date.now();
      const dur = reduce ? 0 : 650;
      if (anim) root.cancelAnimationFrame(anim);
      // рыскание — коротким путём
      let dy = target.yaw - from.yaw;
      while (dy > Math.PI) dy -= 2 * Math.PI;
      while (dy < -Math.PI) dy += 2 * Math.PI;
      const step = (now) => {
        const u = dur ? Math.min(1, (now - t0) / dur) : 1;
        const e = MC.anim ? MC.anim.ease(u) : u;
        cam = {
          tx: from.tx + (target.tx - from.tx) * e, ty: from.ty + (target.ty - from.ty) * e, tz: from.tz + (target.tz - from.tz) * e,
          yaw: from.yaw + dy * e, pitch: from.pitch + (target.pitch - from.pitch) * e, dist: from.dist * Math.pow(target.dist / from.dist, e),
        };
        Object.keys(spreadT).forEach((k) => { spread[k] = (sp0[k] || 0) + ((spreadT[k] || 0) - (sp0[k] || 0)) * e; });
        relayout();
        paint();
        if (u < 1) anim = root.requestAnimationFrame(step);
        else anim = null;
      };
      if (!dur) step(t0);
      else anim = root.requestAnimationFrame(step);
    }

    /* ---- построение сцены (один раз на модель) */
    let els = {};
    let polyOf = {};
    let sliceEls = [];
    let rayEls = [];
    let labEls = [];
    let trEls = [];
    let layerDim = {};
    let scaleOf = {};
    let hovSet = [];
    let hovId = null;
    /** Пул элементов SVG в группе: элементы живут между перестройками, лишние прячутся. */
    const pool = (g, tag) => {
      const arr = [];
      let used = 0;
      return {
        get(cls) {
          if (!arr[used]) {
            arr[used] = SV(tag);
            g.append(arr[used]);
          }
          const e = arr[used++];
          e.removeAttribute('display');
          if (cls != null && e.getAttribute('class') !== cls) e.setAttribute('class', cls);
          return e;
        },
        start() { used = 0; },
        end() { for (let k = used; k < arr.length; k++) arr[k].setAttribute('display', 'none'); },
      };
    };
    const flLines = pool(gFloor, 'line');
    const flShadows = pool(gFloor, 'polygon');
    const wPolys = pool(gWin, 'polygon');
    const wLines = pool(gWin, 'line');
    function cellClass(c, layerKey, extra) {
      const cls = ['c3-cell'];
      if (!c.show) cls.push('unk');
      else if (c.v > 0) cls.push('pos');
      else if (c.v < 0) cls.push('neg');
      if (extra) cls.push(extra);
      return cls.join(' ');
    }
    function build() {
      M = model(p, Math.min(st.t, U() - 1), st.phase, known(), lang);
      DET = st.sel ? detail(p, Math.min(st.t, U() - 1), st.phase, st.sel, lang, known()) : null;
      if (st.det && !DET) st.det = false;
      if (!(st.det && DET && DET.terms.length > 1)) stopSteps();
      CH = st.sel ? chain(p, st.sel) : null;
      relayout();
      gScene.replaceChildren();
      gRays.replaceChildren();
      gLab.replaceChildren();
      gTr.replaceChildren();
      els = {};
      polyOf = {};
      sliceEls = [];
      rayEls = [];
      labEls = [];
      trEls = [];
      hovSet = [];
      hovId = null;
      const selId = st.sel ? qid(st.sel) : null;
      const passSet = st.pass ? new Set(st.pass.ids) : null;
      const passSel = st.pass ? st.pass.sel : null;
      const rel = CH ? CH.all : null;
      const term = st.term != null && DET ? DET.terms[st.term] : null;
      const termSet = term ? new Set([term.srcA, term.srcB]) : null;
      // уровень «клетка»: яркие только срезы, через которые идёт путь клетки; уровень «слой» — только сам слой
      const onPath = (sl) => rel && sl.cells.some((row) => row.some((c) => c.id && rel.has(c.id)));
      const dimSlice = (key, sl) => (st.det ? true : rel ? !onPath(sl) && !(sl.pad && [...rel].some((x) => x.startsWith('xp:' + sl.idx + ':'))) : st.focus && st.focus !== key);
      const dimLayer = (key) => (st.det ? true : rel ? M.byKey[key].slices.every((sl) => dimSlice(key, sl)) : !!(st.focus && st.focus !== key));
      layerDim = {};
      scaleOf = {};
      M.layers.forEach((L) => {
        const vals = [];
        L.slices.forEach((sl) => sl.cells.forEach((row) => row.forEach((c) => { if (c.show && !sl.aux) vals.push(Math.abs(c.v)); })));
        scaleOf[L.key] = Math.max(1e-9, ...vals);
        layerDim[L.key] = dimLayer(L.key) || !!L.dim;
      });
      const addSlice = (sl, layerKey, opt) => {
        // quiet — карта ушла в фон из-за выбора слоя или клетки: её числа только мешали бы читать выбранное
        const g = SV('g', { class: 'c3-sl' + (opt.dim ? ' dim' : '') + (opt.quiet ? ' quiet' : '') + (opt.det ? ' det' : '') + (sl.aux ? ' aux' : ''), 'data-sid': opt.sid });
        // пластина: четыре боковые грани (видны те, что повёрнуты к камере) и лицевая сторона
        const sides = [0, 1, 2, 3].map((k) => SV('polygon', { class: 'c3-side ' + (k % 2 ? 'v' : 'h') }));
        const back = SV('polygon', { class: 'c3-back' });
        g.append(...sides, back);
        const cells = [];
        const pr = opt.pad || 0;
        if (pr) {
          for (let r = -pr; r < sl.rows + pr; r++) for (let c = -pr; c < sl.cols + pr; c++) {
            if (r >= 0 && r < sl.rows && c >= 0 && c < sl.cols) continue;
            const id = idOf('xp', sl.idx, r, c);
            const inRel = (rel && rel.has(id)) || (passSet && passSet.has(id)) || (termSet && termSet.has(id));
            const poly = SV('polygon', { class: 'c3-cell pad' + (inRel ? ' rel' : ''), 'data-id': id });
            poly.dataset.name = X.pad;
            poly.dataset.val = '0';
            const tx = SV('text', { class: 'c3-num pad' }, null);
            tx.textContent = '0';
            g.append(poly, tx);
            cells.push({ r, c, poly, tx, pad: true });
            polyOf[id] = poly;
          }
        }
        sl.cells.forEach((row, r) => row.forEach((c, k) => {
          const id = c.id || (opt.det ? opt.sid + '/' + r + '/' + k : null);
          let extra = '';
          const on = (set) => set && c.id && set.has(c.id);
          if (opt.det) {
            if (c.win) extra += ' win';
            if (c.term != null && st.term === c.term) extra += ' sel';
            else if (c.term != null && st.upto != null && c.term < st.upto) extra += ' acc';
            if (term && c.src && termSet.has(c.src)) extra += ' rel';
          } else {
            if (c.id === selId || c.id === passSel) extra += ' sel';
            else if (rel && !rel.has(c.id) && !(termSet && termSet.has(c.id))) extra += ' fade';
            else if (on(rel) || on(passSet) || on(termSet)) extra += ' rel';
          }
          const poly = SV('polygon', { class: cellClass(c, layerKey, extra.trim()), 'data-id': id || '', style: '--a:' + (c.show ? Math.min(1, Math.abs(c.v) / (opt.scale || 1)).toFixed(3) : 0) });
          if (opt.det) {
            poly.dataset.det = '1';
            if (c.term != null) poly.dataset.term = String(c.term);
            if (c.src) poly.dataset.src = c.src;
          } else if (c.id) polyOf[c.id] = poly;
          poly.dataset.name = c.name || '';
          poly.dataset.val = c.show ? fmt(c.v) : '?';
          const tx = SV('text', { class: 'c3-num' + (c.show ? '' : ' unk') });
          tx.textContent = c.show ? fmt(c.v) : '?';
          g.append(poly, tx);
          cells.push({ r, c: k, poly, tx, id });
          if (id) els[id] = { sid: opt.sid, r, c: k };
        }));
        const lab = opt.label ? SV('text', { class: 'c3-slab' }) : null;
        if (lab) {
          lab.textContent = opt.label;
          g.append(lab);
        }
        gScene.append(g);
        sliceEls.push({ sid: opt.sid, g, back, sides, cells, lab, pad: pr, layer: layerKey, det: !!opt.det });
      };
      M.layers.forEach((L) => {
        L.slices.forEach((sl) => addSlice(sl, L.key, { sid: sl.sid, pad: sl.pad, scale: sl.aux ? Math.max(1e-9, ...sl.cells.map((r) => Math.abs(r[0].v))) : scaleOf[L.key], dim: dimSlice(L.key, sl) || L.dim, quiet: !!dimSlice(L.key, sl), label: sl.label }));
        const t1 = SV('text', { class: 'c3-ltitle' + (layerDim[L.key] ? ' dim' : '') + (st.focus === L.key ? ' on' : ''), 'data-layer': L.key });
        // на узком экране размер — в той же строке, что название (под картой ему нет места)
        t1.textContent = vert ? L.title + ' · ' + dimText(L) : L.title;
        const t2 = SV('text', { class: 'c3-ldim' + (layerDim[L.key] ? ' dim' : '') });
        t2.textContent = vert ? '' : dimText(L);
        gLab.append(t1, t2);
        labEls.push({ key: L.key, t1, t2 });
      });
      if (st.det && DET) {
        DET.rows.forEach((row, ri) => row.forEach((it, k) => {
          if (it.grid) {
            const sl = { rows: it.grid.m.length, cols: it.grid.m[0].length, cells: it.grid.m };
            const sc = Math.max(1e-9, ...[].concat(...it.grid.m).filter((c) => c.show).map((c) => Math.abs(c.v)));
            addSlice(sl, 'det', { sid: 'det/' + ri + '/' + k, det: true, scale: sc, label: it.grid.label });
          } else {
            const tx = SV('text', { class: 'c3-op' });
            tx.textContent = it.op;
            gLab.append(tx);
            labEls.push({ op: 'op/' + ri + '/' + k, t1: tx });
          }
        }));
      }
      // операции между слоями: стрелка и подпись
      if (!st.det) {
        transitions(M, lay, lang, vert).forEach((tr) => {
          const dim = (st.focus && st.focus !== tr.a && st.focus !== tr.b) || (rel && !(layerDim[tr.a] === false && layerDim[tr.b] === false));
          const cls = (st.phase === 'bw' ? ' bw' : '') + (dim ? ' dim' : '');
          const ln = SV('line', { class: 'c3-arrow' + cls });
          const hd = SV('polygon', { class: 'c3-ahead' + cls });
          const t1 = SV('text', { class: 'c3-trl' + cls });
          t1.textContent = tr.main;
          const t2 = tr.sub ? SV('text', { class: 'c3-trs2' + cls }) : null;
          if (t2) t2.textContent = tr.sub;
          gTr.append(ln, hd);
          gLab.append(t1);
          if (t2) gLab.append(t2);
          trEls.push({ ln, hd, t1, t2, main: tr.main, sub: tr.sub });
        });
      }
      // связи
      const rs = [];
      if (CH && !st.det) rays(p, CH, lay).forEach((rr) => rs.push(rr));
      if (st.pass && st.pass.sel && !st.win) rays(p, chain(p, qOfId(st.pass.sel)), lay).filter((rr) => rr.kind === 'back').forEach((rr) => rs.push(Object.assign({}, rr, { kind: 'pass' })));
      if (pref.links && !st.det) linksAll().forEach((rr) => rs.push(rr));
      if (st.det && DET) detLinks().forEach((rr) => rs.push(rr));
      rs.forEach((rr) => {
        const ln = SV('line', { class: 'c3-ray ' + rr.kind + (st.phase === 'bw' ? ' bw' : '') });
        if (rr.w != null) ln.style.strokeWidth = String(rr.w);
        gRays.append(ln);
        rayEls.push({ ln, rr });
      });
      built = true;
      paint();
      drawPanel();
      drawCrumbs();
      drawLegend();
    }
    const qOfId = (id) => {
      const a = id.split(':');
      const n = a.slice(1).map(Number);
      switch (a[0]) {
        case 'x': return { g: 'x', c: n[0], i: n[1], j: n[2] };
        case 'k': return { g: 'k', f: n[0], c: n[1], u: n[2], v: n[3] };
        case 'b': return { g: 'b', f: n[0] };
        case 'z': case 'a': case 'p': return { g: a[0], f: n[0], i: n[1], j: n[2] };
        case 'h': return { g: 'h', k: n[0] };
        case 'w': return { g: 'w', i: n[0], k: n[1] };
        case 'c': case 'o': return { g: a[0], i: n[0] };
        case 'L': return { g: 'L' };
        default: return null;
      }
    };
    function dimText(L) {
      const sl = L.slices.filter((x) => !x.aux);
      if (L.key === 'k') return d.F + '×' + d.C + '×' + d.k + '×' + d.k + ' + ' + d.F;
      if (L.key === 'w') return d.nO + '×' + d.flat + ' + ' + d.nO;
      if (L.key === 'h' || L.key === 'o') return String(sl[0].rows);
      if (L.key === 'L') return '1';
      return sl.length + '×' + sl[0].rows + '×' + sl[0].cols;
    }
    /** «Все связи»: свёртка — окно на каждую клетку (тонко), пулинг — окна, выпрямление, полносвязный слой. */
    function linksAll() {
      const out = [];
      const pt = (id) => {
        const [sid, r, c] = slot(id, d);
        return lay.slices[sid] ? cellPos(lay.slices[sid], r, c) : null;
      };
      const add = (a, b, kind, w) => {
        const pa = pt(a);
        const pb = pt(b);
        if (pa && pb) out.push({ kind, a: pa, b: pb, w });
      };
      if (M.byKey.h) R(d.flat).forEach((k) => {
        const [f, i, j] = AA.unflat(d, k);
        add(idOf(d.pool ? 'p' : 'a', f, i, j), idOf('h', k), 'flat');
      });
      if (M.byKey.o && M.byKey.h) {
        const r = AA.runOf(s, Math.min(st.t, U() - 1) + 1)[Math.min(st.t, U() - 1)];
        const mx = Math.max(1e-9, ...[].concat(...r.net.W).map(Math.abs));
        R(d.nO).forEach((i) => R(d.flat).forEach((k) => add(idOf('h', k), idOf('o', i), r.net.W[i][k] >= 0 ? 'wpos' : 'wneg', 0.6 + 2.4 * Math.abs(r.net.W[i][k]) / mx)));
      }
      if (M.byKey.p) R(d.F).forEach((f) => R(d.Hp).forEach((i) => R(d.Wp).forEach((j) => AA.poolCells(d, i, j).forEach(([a, b]) => add(idOf('a', f, a, b), idOf('p', f, i, j), 'pool')))));
      if (M.byKey.a && M.byKey.z) R(d.F).forEach((f) => R(d.Ho).forEach((i) => R(d.Wo).forEach((j) => add(idOf('z', f, i, j), idOf('a', f, i, j), 'act'))));
      return out;
    }
    /** Связи разбора: клетки разбора — к своим клеткам в сети (окно, ядро, результат). */
    function detLinks() {
      const out = [];
      const term = st.term != null ? DET.terms[st.term] : null;
      if (!term) return out;
      DET.rows.forEach((row, ri) => row.forEach((it, k) => {
        if (!it.grid) return;
        const sl = lay.slices['det/' + ri + '/' + k];
        if (!sl) return;
        it.grid.m.forEach((rw, r) => rw.forEach((c, j) => {
          if (!c.src) return;
          if (!(c.src === term.srcA || c.src === term.srcB)) return;
          const [sid, rr, cc] = slot(c.src, d);
          const tsl = lay.slices[sid];
          if (!tsl) return;
          out.push({ kind: term ? 'term' : 'det', a: cellPos(sl, r, j), b: cellPos(tsl, rr, cc) });
        }));
      }));
      return out;
    }

    /* ---- кадр: проекция, порядок, размеры */
    /** Подпись помещается в кадр целиком (иначе — прячем, а не режем краем сцены). */
    const rightAt = (y) => (y < 175 ? W - 50 : W - 3);
    const inFrame = (x, y, w) => x - w / 2 >= 3 && x + w / 2 <= rightAt(y) && y >= 12 && y <= Hh - 3;
    /** Середина подписи, сдвинутая так, чтобы подпись целиком была в кадре (null — подписи здесь не место). */
    const fitX = (x, y, w) => {
      const R0 = rightAt(y);
      if (y < 12 || y > Hh - 3 || x < -w / 4 || x > W + w / 4 || w > R0 - 6) return null;
      return Math.max(3 + w / 2, Math.min(R0 - w / 2, x));
    };
    /**
     * Рамки окон: окно входа (или карты A) приподнято над картой, от его углов — лучи к клетке результата.
     * В «Проходе по слоям» рамка скользит от окна прошлого шага к новому (e — доля пути).
     */
    function drawFrames(P, list, cls) {
      list.forEach((fr) => {
        const pv = fr.prev && fr.prev.boxes.length === fr.boxes.length ? fr.prev : null;
        const e = fr.e == null ? 1 : fr.e;
        const mix = (a, b) => a + (b - a) * e;
        const so = lay.slices[fr.out.sid];
        if (!so) return;
        const po = pv && pv.out.sid === fr.out.sid ? pv.out : fr.out;
        const orr = mix(po.r, fr.out.r);
        const occ = mix(po.c, fr.out.c);
        const oc = rectCorners(so, orr, occ, orr, occ, CELL / 2 + 0.05).map((q) => P([q[0], q[1], q[2] + 0.06]));
        fr.boxes.forEach((bx, k) => {
          const sl = lay.slices[bx.sid];
          if (!sl) return;
          const pb = pv && pv.boxes[k].sid === bx.sid ? pv.boxes[k] : bx;
          const cs = rectCorners(sl, mix(pb.r0, bx.r0), mix(pb.c0, bx.c0), mix(pb.r1, bx.r1), mix(pb.c1, bx.c1), CELL / 2 + 0.1).map((q) => P([q[0], q[1], q[2] + 0.14]));
          if (cs.some((q) => q.z < 0.3) || oc.some((q) => q.z < 0.3)) return;
          wPolys.get('c3-winf ' + cls).setAttribute('points', cs.map((q) => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' '));
          for (let i = 0; i < 4; i++) {
            const ln = wLines.get('c3-ray ' + cls);
            ln.setAttribute('x1', cs[i].x.toFixed(1));
            ln.setAttribute('y1', cs[i].y.toFixed(1));
            ln.setAttribute('x2', oc[i].x.toFixed(1));
            ln.setAttribute('y2', oc[i].y.toFixed(1));
          }
        });
      });
    }
    /** Пирамиды-подсказки на виде «вся сеть»: первое окно свёртки → клетка Z, первое окно пулинга → клетка P. */
    function pyramids() {
      const out = [];
      if (st.phase === 'bw' || st.phase === 'up') return out;
      if (lay.slices['x/0'] && lay.slices['z/0']) out.push({ boxes: [{ sid: 'x/0', r0: -d.pad, c0: -d.pad, r1: d.k - 1 - d.pad, c1: d.k - 1 - d.pad }], out: { sid: 'z/0', r: 0, c: 0 } });
      if (d.pool && lay.slices['a/0'] && lay.slices['p/0']) out.push({ boxes: [{ sid: 'a/0', r0: 0, c0: 0, r1: 1, c1: 1 }], out: { sid: 'p/0', r: 0, c: 0 } });
      return out;
    }
    function paint() {
      if (!built || !lay) return;
      const P = projector(cam, W, Hh);
      const E = basis(cam).e;
      const order = [];
      const fmtP = (qs) => qs.map((q) => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' ');
      // пол (или стена) и тени слоёв — до карт, чтобы карты лежали над ними
      flLines.start();
      flShadows.start();
      gFloor.setAttribute('class', 'c3-floor' + (levelOf() >= 1 || st.pass ? ' far' : ''));
      if (floor && !st.det) {
        const away = floor.axis === 1 ? E[1] < floor.at + 0.3 : E[2] < floor.at + 0.3;
        // пол, на который смотрят почти с ребра, — лишь пучок линий у горизонта: гасим его
        const graze = floor.axis === 1 ? Math.min(1, Math.max(0, (Math.abs(cam.pitch) - 0.05) / 0.15)) : 1;
        if (!away && graze > 0) {
          floor.lines.forEach((l) => {
            if (l.op < 0.04) return;
            const a = P(l.a);
            const b = P(l.b);
            if (a.z < 0.3 || b.z < 0.3) return;
            const e = flLines.get('c3-fl');
            e.setAttribute('x1', a.x.toFixed(1));
            e.setAttribute('y1', a.y.toFixed(1));
            e.setAttribute('x2', b.x.toFixed(1));
            e.setAttribute('y2', b.y.toFixed(1));
            e.style.opacity = (l.op * 0.5 * graze).toFixed(2);
          });
          floor.shadows.forEach((sh) => {
            const qs = sh.pts.map(P);
            if (qs.some((q) => q.z < 0.3)) return;
            const sp = flShadows.get('c3-shadow' + (layerDim[sh.key] ? ' dim' : ''));
            sp.setAttribute('points', fmtP(qs));
            sp.style.opacity = graze < 1 ? graze.toFixed(2) : '';
          });
        }
      }
      flLines.end();
      flShadows.end();
      sliceEls.forEach((S) => {
        const sl = lay.slices[S.sid];
        if (!sl) {
          S.g.setAttribute('display', 'none');
          return;
        }
        S.g.removeAttribute('display');
        const pr = S.pad || 0;
        const fw = rectCorners(sl, -pr, -pr, sl.rows - 1 + pr, sl.cols - 1 + pr, 0.52);
        const back = fw.map(P);
        const behind = back.some((q) => q.z < 0.3);
        if (behind) {
          S.g.setAttribute('display', 'none');
          return;
        }
        S.back.setAttribute('points', fmtP(back));
        // боковые грани пластины: верх, право, низ, лево — видна та, чья наружная нормаль смотрит на камеру
        const bk = fw.map((q) => [q[0], q[1], q[2] - THK]);
        const NRM = [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]];
        S.sides.forEach((el, k) => {
          const i = k;
          const j = (k + 1) % 4;
          const n = NRM[k];
          const q = fw[i];
          if ((E[0] - q[0]) * n[0] + (E[1] - q[1]) * n[1] + (E[2] - q[2]) * n[2] <= 0) return el.setAttribute('display', 'none');
          const qs = [fw[i], fw[j], bk[j], bk[i]].map(P);
          if (qs.some((x) => x.z < 0.3)) return el.setAttribute('display', 'none');
          el.removeAttribute('display');
          el.setAttribute('points', fmtP(qs));
          return undefined;
        });
        const ctr = P([sl.x, sl.y, sl.z]);
        order.push({ S, z: ctr.z });
        S.cells.forEach((c) => {
          const cs = rectCorners(sl, c.r, c.c, c.r, c.c, CELL / 2).map(P);
          c.poly.setAttribute('points', fmtP(cs));
          const cx = (cs[0].x + cs[1].x + cs[2].x + cs[3].x) / 4;
          const cy = (cs[0].y + cs[1].y + cs[2].y + cs[3].y) / 4;
          const w = Math.min(Math.hypot(cs[1].x - cs[0].x, cs[1].y - cs[0].y), Math.hypot(cs[3].x - cs[0].x, cs[3].y - cs[0].y) * 1.6);
          const len = (c.tx.textContent || '').length;
          const fsz = Math.min(15, Math.max(8, (w / Math.max(3.2, len * 0.62)) * 1.05));
          const show = pref.numbers && w >= 22 && fsz * len * 0.58 <= w * 1.08;
          if (show) {
            c.tx.removeAttribute('display');
            c.tx.setAttribute('x', cx.toFixed(1));
            c.tx.setAttribute('y', cy.toFixed(1));
            c.tx.setAttribute('font-size', fsz.toFixed(1));
          } else c.tx.setAttribute('display', 'none');
        });
        const cellPx = ctr.s * CELL;
        if (S.lab && ((!S.det && (st.det || ((spread[S.layer] || 0) < 0.5 && !/^(b|c|y)\b|^[wc]$/.test(S.sid)))) || cellPx < 13)) S.lab.setAttribute('display', 'none');
        else if (S.lab) {
          const top = rectCorners(sl, -pr, 0, -pr, sl.cols - 1, 0.5).map(P);
          const lx = (top[0].x + top[1].x) / 2;
          const ly = Math.min(top[0].y, top[1].y) - 5;
          const k = Math.max(9, Math.min(13, ctr.s * 0.35));
          if (!inFrame(lx, ly, S.lab.textContent.length * k * 0.6)) S.lab.setAttribute('display', 'none');
          else {
            S.lab.removeAttribute('display');
            S.lab.setAttribute('x', lx.toFixed(1));
            S.lab.setAttribute('y', ly.toFixed(1));
            S.lab.setAttribute('font-size', k.toFixed(1));
          }
        }
      });
      order.sort((a, b) => b.z - a.z);
      order.forEach((x) => gScene.appendChild(x.S.g));
      // подписи слоёв
      labEls.forEach((L) => {
        if (L.op) {
          const sl = lay.slices[L.op];
          if (!sl) return;
          const q = P([sl.x, sl.y, sl.z]);
          if (q.z < 0.3) return L.t1.setAttribute('display', 'none');
          L.t1.removeAttribute('display');
          L.t1.setAttribute('x', q.x.toFixed(1));
          L.t1.setAttribute('y', q.y.toFixed(1));
          L.t1.setAttribute('font-size', Math.max(12, Math.min(30, q.s * 0.55)).toFixed(1));
          return undefined;
        }
        const g = lay.layers[L.key];
        const hide = () => {
          L.t1.setAttribute('display', 'none');
          L.t2.setAttribute('display', 'none');
        };
        // в разборе сеть — фон: её подписи не нужны и не должны торчать по краям
        if (!g || st.det) return hide();
        const top = P([g.x, g.y + g.h / 2 + 1.1, g.z]);
        const bot = P([g.x, g.y - g.h / 2 - 0.9, g.z]);
        if (top.z < 0.3) return hide();
        let x1 = top.x;
        let y1 = top.y;
        let x2 = bot.x;
        let y2 = bot.y + 10;
        if (L.key === 'k' || L.key === 'w') {
          // ядра и веса висят над картами: размер — под названием, а не под ними
          y1 = top.y - 13;
          x2 = top.x;
          y2 = top.y + 1;
        }
        const f1 = fitX(x1, y1, L.t1.textContent.length * 7.3);
        L.t1.setAttribute('display', f1 != null ? 'inline' : 'none');
        if (f1 != null) {
          L.t1.setAttribute('x', f1.toFixed(1));
          L.t1.setAttribute('y', y1.toFixed(1));
        }
        const f2 = L.t2.textContent ? fitX(x2, y2, L.t2.textContent.length * 6.6) : null;
        const ok2 = f2 != null && (f1 != null || (L.key !== 'k' && L.key !== 'w'));
        L.t2.setAttribute('display', ok2 ? 'inline' : 'none');
        if (ok2) {
          L.t2.setAttribute('x', f2.toFixed(1));
          L.t2.setAttribute('y', y2.toFixed(1));
        }
        return undefined;
      });
      // стрелки операций между слоями
      const TR = trEls.length ? transitions(M, lay, lang, vert) : [];
      trEls.forEach((T, k) => {
        const tr = TR[k];
        const hide = () => [T.ln, T.hd, T.t1, T.t2].forEach((e) => e && e.setAttribute('display', 'none'));
        if (!tr) return hide();
        const a = P(tr.from);
        const b = P(tr.to);
        if (a.z < 0.3 || b.z < 0.3) return hide();
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 16) return hide();
        const ux = dx / len;
        const uy = dy / len;
        const hs = Math.min(8, len * 0.3);
        T.ln.removeAttribute('display');
        T.hd.removeAttribute('display');
        T.ln.setAttribute('x1', a.x.toFixed(1));
        T.ln.setAttribute('y1', a.y.toFixed(1));
        T.ln.setAttribute('x2', (b.x - ux * hs * 0.7).toFixed(1));
        T.ln.setAttribute('y2', (b.y - uy * hs * 0.7).toFixed(1));
        T.hd.setAttribute('points', [[b.x, b.y], [b.x - ux * hs - uy * hs * 0.5, b.y - uy * hs + ux * hs * 0.5], [b.x - ux * hs + uy * hs * 0.5, b.y - uy * hs - ux * hs * 0.5]].map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '));
        const fsz = Math.max(10, Math.min(13, ((a.s + b.s) / 2) * 0.48));
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        // горизонтально подпись — над стрелкой, ниже — уточнение; сверху вниз — слева от стрелки
        // сверху вниз подпись слева от стрелки, а если слева тесно — справа
        const side = vert && !inFrame(mx - 10 - (T.main.length * fsz * 0.56) / 2, my, T.main.length * fsz * 0.56) ? 1 : -1;
        const place = (el, text, dyy, small) => {
          if (!el) return;
          const f = small ? fsz - 1.5 : fsz;
          const w = text.length * f * 0.56;
          const x = vert ? mx + side * (10 + w / 2) : mx;
          const y = my + dyy;
          const room = vert ? true : w <= len + 34;
          if (!room || !inFrame(x, y, w)) return el.setAttribute('display', 'none');
          el.removeAttribute('display');
          el.setAttribute('text-anchor', vert ? (side < 0 ? 'end' : 'start') : 'middle');
          el.setAttribute('x', (vert ? mx + side * 10 : mx).toFixed(1));
          el.setAttribute('y', y.toFixed(1));
          el.setAttribute('font-size', f.toFixed(1));
          return undefined;
        };
        place(T.t1, T.main, vert ? (T.t2 ? -4 : 4) : -8, false);
        place(T.t2, T.sub || '', vert ? fsz + 1 : fsz + 3, true);
        return undefined;
      });
      rayEls.forEach(({ ln, rr }) => {
        const a = P(rr.a);
        const b = P(rr.b);
        if (a.z < 0.3 || b.z < 0.3) return ln.setAttribute('display', 'none');
        ln.removeAttribute('display');
        ln.setAttribute('x1', a.x.toFixed(1));
        ln.setAttribute('y1', a.y.toFixed(1));
        ln.setAttribute('x2', b.x.toFixed(1));
        ln.setAttribute('y2', b.y.toFixed(1));
        return undefined;
      });
      // рамки окон: скользящее окно «Прохода» или пирамиды-подсказки на виде «вся сеть»
      wPolys.start();
      wLines.start();
      if (st.win && st.win.cur) drawFrames(P, [Object.assign({}, st.win.cur, { prev: st.win.prev, e: st.win.e })], 'pass');
      else if (levelOf() === 0 && !st.pass && !pref.links) drawFrames(P, pyramids(), 'fr');
      wPolys.end();
      wLines.end();
      lvl.textContent = X.level + ': ' + X.levels[levelOf()];
    }

    /* ---- панель */
    const tex = (src) => H('div', { class: 'c3-m' }, MC.math.tex('\\displaystyle ' + src, false));
    function statsOf(L) {
      const vals = [];
      L.slices.forEach((sl) => { if (!sl.aux) sl.cells.forEach((row) => row.forEach((c) => vals.push(c.v))); });
      if (!L.show) return X.hiddenLayer;
      const mn = Math.min(...vals);
      const mx = Math.max(...vals);
      const mean = vals.reduce((a, v) => a + v, 0) / vals.length;
      let t = X.stats(fmt(mn), fmt(mx), fmt(mean), vals.length);
      if (L.key === 'a' && s.act === 'relu' && st.phase !== 'bw') t += ' · ' + X.zeros(vals.filter((v) => v === 0).length, vals.length);
      return t;
    }
    function drawPanel() {
      const parts = [];
      const lv = levelOf();
      const tt = Math.min(st.t, U() - 1);
      if (lv === 0) {
        const ov = overview(p, lang);
        parts.push(H('h4', null, X.shapes));
        parts.push(H('div', { class: 'table-wrap' }, H('table', { class: 'data c3-tab' },
          H('thead', null, H('tr', null, ...X.head.map((h) => H('th', null, h)))),
          H('tbody', null, ...ov.rows.map((r) => {
            const b = H('button', { type: 'button', class: 'c3-link' }, r.title);
            b.addEventListener('click', () => focusLayer(r.key));
            return H('tr', null, H('td', null, b), H('td', null, r.shape), H('td', null, r.params ? String(r.params) : '—'));
          }), H('tr', { class: 'c3-tot' }, H('td', null, X.total), H('td', null, ''), H('td', null, String(ov.total)))))));
        if (ov.rf[0]) parts.push(H('p', null, X.rf(ov.rf[0], ov.rf[1])));
      } else if (lv === 1) {
        const L = M.byKey[st.focus];
        if (L) {
          parts.push(H('h4', null, L.title + ' · ' + dimText(L)));
          parts.push(H('p', null, MC.fig.rich((st.phase === 'bw' ? X.layB : X.lay)[st.focus] || '')));
          parts.push(H('p', { class: 'c3-stats' }, statsOf(L)));
          if (L.show) {
            const hg = histEl(L);
            if (hg) parts.push(hg);
          }
          const hidden = L.key0 && !L.show;
          if (hidden && o.reveal) parts.push(revealBtn([L.key0]));
        }
      } else {
        const R0 = V().inspect(p, tt, st.phase, st.sel, lang, known());
        parts.push(H('h4', null, MC.fig.rich(R0.title)));
        R0.lines.forEach((l) => parts.push(l.m ? tex(l.m) : H('p', null, MC.fig.rich(l.t))));
        if (CH) {
          const cnt = (levels) => levels.reduce((a, l) => a + l.ids.length, 0);
          const byL = (levels) => levels.map((l) => (X.L[l.layer] || l.layer) + ': ' + l.ids.length).join(' · ');
          const nb = cnt(CH.back);
          const nf = cnt(CH.fwd);
          if (nb) parts.push(H('p', { class: 'c3-chain' }, H('strong', null, X.dep + ': '), X.cells(nb) + ' — ' + byL(CH.back) + (CH.params.size ? ' · ' + X.L.k.split(',')[0] + '/' + X.L.w.split(',')[0] + ': ' + CH.params.size : '')));
          if (nf) parts.push(H('p', { class: 'c3-chain' }, H('strong', null, X.inf + ': '), X.cells(nf) + ' — ' + byL(CH.fwd)));
        }
        const acts = [];
        if (DET && !st.det) {
          const b = MC.ui.button(X.btn.explode, { small: true, kind: 'primary', icon: 'search' });
          b.addEventListener('click', () => explode(true));
          acts.push(b);
        }
        if (st.det) {
          const b = MC.ui.button(X.btn.back, { small: true, icon: 'back' });
          b.addEventListener('click', () => explode(false));
          acts.push(b);
          if (DET && DET.terms.length > 1) {
            const sb = MC.ui.button(X.btn2.steps, { small: true, kind: stepBox.hidden ? 'primary' : null, icon: 'play' });
            sb.addEventListener('click', () => (stepBox.hidden ? startSteps() : (stopSteps(), rebuild())));
            sb.setAttribute('aria-pressed', String(!stepBox.hidden));
            acts.push(sb);
          }
        }
        if (trail.length) {
          const tb = MC.ui.button(X.btn2.back(trail[trail.length - 1].name), { small: true, icon: 'back' });
          tb.addEventListener('click', goBack);
          acts.unshift(tb);
        }
        if (!st.det) {
          const b = MC.ui.button(X.btn.path, { small: true, icon: 'links' });
          b.addEventListener('click', () => pathView());
          acts.push(b);
        }
        if (o.ask) {
          const b = MC.ui.button(X.btn.ask, { small: true, icon: 'chat' });
          b.addEventListener('click', () => o.ask(X.askText(R0.title.replace(/\$/g, ''))));
          acts.push(b);
        }
        if (DET && DET.keys.length && o.reveal) acts.push(revealBtn(DET.keys));
        parts.push(H('div', { class: 'c3-acts' }, ...acts));
        if (st.det && DET) {
          parts.push(H('h4', null, X.detT(DET.title)));
          if (DET.terms.length > 1) parts.push(H('p', { class: 'c3-muted' }, X.prodHint));
          if (st.term != null && DET.terms[st.term]) {
            const tm = DET.terms[st.term];
            parts.push(H('p', { class: 'c3-term' }, H('strong', null, X.termT + ': '), X.termOf(tm.a, tm.b, tm.show ? fmt(tm.av) + ' · ' + fmt(tm.bv) + ' = ' + fmt(tm.v) : fmt(tm.av) + ' · ' + fmt(tm.bv) + ' = ?')));
            // сумма произведений до этого слагаемого включительно — видно, как набирается результат
            const upto = st.upto != null ? st.upto : st.term;
            const part = DET.terms.slice(0, upto + 1);
            const ok = part.every((x) => x.show);
            parts.push(H('p', { class: 'c3-term c3-run' }, X.runSum(upto + 1, DET.terms.length, ok ? fmt(part.reduce((a, x) => a + x.v, 0)) : '?')));
            // «Глубже»: множитель — тоже клетка сети, у неё своё вычисление
            const deep = [tm.srcA, tm.srcB].filter((id, k, arr) => id && /^(x|k|b|z|a|p|h|w|c|o):/.test(id) && arr.indexOf(id) === k && id !== qid(st.sel));
            if (deep.length) {
              parts.push(H('p', { class: 'c3-muted' }, X.deeperHint));
              parts.push(H('div', { class: 'c3-acts' }, ...deep.map((id) => {
                const nm = id === tm.srcA ? tm.a : tm.b;
                const b = MC.ui.button(X.btn2.deeper(nm), { small: true, icon: 'search' });
                b.addEventListener('click', () => drill(id));
                return b;
              })));
            }
          }
        }
      }
      panel.replaceChildren(...parts);
    }
    function revealBtn(keys) {
      const b = MC.ui.button(X.btn.reveal, { small: true, icon: 'eye', title: X.revealWarn });
      b.addEventListener('click', () => {
        o.reveal(keys);
        rebuild();
      });
      return H('span', { class: 'c3-rev' }, b, H('span', { class: 'c3-muted' }, ' ' + X.revealWarn));
    }
    function drawCrumbs() {
      const items = [];
      const crumb = (label, fn, cur) => {
        const b = H('button', { type: 'button', class: 'c3-crumb' + (cur ? ' cur' : ''), 'aria-current': cur ? 'step' : null }, label);
        if (!cur) b.addEventListener('click', fn);
        items.push(b);
      };
      const lv = levelOf();
      crumb(X.root, () => goTo(0), lv === 0);
      if (st.focus || st.sel) {
        const key = st.focus || layerOfId(qid(st.sel));
        const L = M.byKey[key];
        if (L) crumb(L.title, () => { st.sel = null; st.det = false; st.term = null; focusLayer(key); }, lv === 1);
      }
      if (st.sel) {
        const R0 = V().inspect(p, Math.min(st.t, U() - 1), st.phase, st.sel, lang, known());
        const nm = plainTitle(R0.title);
        crumb(nm, () => { st.det = false; st.term = null; rebuild(); flyTo(camFor()); }, lv === 2);
      }
      if (st.det) crumb(X.levels[3], () => { st.term = null; rebuild(); flyTo(camFor()); }, lv === 3);
      if (st.term != null && DET && DET.terms[st.term]) crumb(DET.terms[st.term].a + ' · ' + DET.terms[st.term].b, () => {}, true);
      crumbs.replaceChildren(...items.flatMap((b, k) => (k ? [H('span', { class: 'c3-sep', 'aria-hidden': 'true' }, '›'), b] : [b])));
      chips.replaceChildren(...M.layers.map((L) => {
        const b = H('button', { type: 'button', class: 'c3-chip', 'aria-pressed': String(st.focus === L.key) }, L.title);
        b.addEventListener('click', () => (st.focus === L.key ? goTo(0) : focusLayer(L.key)));
        return b;
      }));
    }
    /** Имя клетки для крошек: последняя формула заголовка разбора («Клетка карты $Z$ $z_{22}$» → z₂₂). */
    const plainTitle = (t) => {
      const all = String(t).match(/\$([^$]*)\$/g);
      return all ? plain(all[all.length - 1].slice(1, -1).split('=')[0]) : String(t).replace(/\$/g, '');
    };

    /* ---- уровни */
    function rebuild() {
      if (!el.open) return;
      build();
    }
    function goTo(level) {
      if (st.pass) stopPass();
      if (level <= 0) {
        st.focus = null;
        st.sel = null;
        st.det = false;
        st.term = null;
        trail.length = 0;
      }
      retarget();
      rebuild();
      fitHome();
      flyTo(camFor());
    }
    function focusLayer(key) {
      if (st.pass) stopPass();
      st.focus = key;
      st.det = false;
      st.term = null;
      trail.length = 0;
      if (st.sel && layerOfId(qid(st.sel)) !== key) st.sel = null;
      retarget();
      rebuild();
      flyTo(camFor());
    }
    function levelUp() {
      if (st.term != null) {
        st.term = null;
        rebuild();
        flyTo(camFor());
        return undefined;
      }
      if (st.det) {
        st.det = false;
        rebuild();
        flyTo(camFor());
        return undefined;
      }
      if (st.sel) st.sel = null;
      else if (st.focus) return goTo(0);
      trail.length = 0;
      rebuild();
      flyTo(camFor());
      return undefined;
    }
    function explode(on) {
      st.det = !!on && !!DET;
      st.term = null;
      rebuild();
      flyTo(camFor());
      if (on) svg.focus({ preventScroll: true });
    }
    function pathView() {
      if (!CH) return;
      // камера под углом на путь клетки: охват всех клеток пути
      const pts = [];
      CH.all.forEach((id) => {
        const [sid, r, c] = slot(id, d);
        if (lay.slices[sid]) pts.push(cellPos(lay.slices[sid], r, c));
      });
      if (!pts.length) return;
      const box = [];
      pts.forEach((q) => [[-0.6, 0.6], [0.6, -0.6]].forEach(([a, b]) => box.push([q[0] + a, q[1] + b, q[2]])));
      const [yw, pt] = angOf(0.55, 0.34);
      flyTo(fitCam(box, yw, pt, W, Hh));
    }
    /** Выбор клетки сцены: камера подлетает к ней и её соседям по формулам; повторный щелчок снимает выбор. */
    function select(q, keepTrail) {
      if (st.pass) stopPass();
      const same = st.sel && JSON.stringify(st.sel) === JSON.stringify(q);
      st.sel = same ? null : q;
      st.det = false;
      st.term = null;
      if (!keepTrail) trail.length = 0;
      rebuild();
      flyTo(camFor());
    }
    const nameOfSel = () => (st.sel ? plainTitle(V().inspect(p, Math.min(st.t, U() - 1), st.phase, st.sel, lang, known()).title) : X.root);
    /** «Глубже»: клетка-множитель становится текущей, сразу с разбором её собственного вычисления. */
    function drill(id) {
      const q = qOfId(id);
      if (!q) return;
      trail.push({ focus: st.focus, sel: st.sel, det: st.det, term: st.term, name: nameOfSel() });
      stopSteps();
      st.focus = null;
      st.sel = q;
      st.term = null;
      st.det = !!detail(p, Math.min(st.t, U() - 1), st.phase, q, lang, known());
      retarget();
      rebuild();
      flyTo(camFor());
    }
    function goBack() {
      const s0 = trail.pop();
      if (!s0) return;
      stopSteps();
      st.focus = s0.focus;
      st.sel = s0.sel;
      st.det = s0.det;
      st.term = s0.term;
      retarget();
      rebuild();
      flyTo(camFor());
    }
    /** Срез модели по его id (для перехода по клеткам стрелками). */
    const sliceOf = (sid) => {
      for (const L of M.layers) for (const sl of L.slices) if (sl.sid === sid) return sl;
      return null;
    };
    /** Стрелки у выбранной клетки: соседняя клетка той же карты; камера летит, только если клетка ушла из кадра. */
    function moveSel(dr, dc) {
      const id = qid(st.sel);
      const [sid, r, c] = slot(id, d);
      const sl = sliceOf(sid);
      if (!sl) return;
      const nr = Math.max(0, Math.min(sl.rows - 1, r + dr));
      const nc = Math.max(0, Math.min(sl.cols - 1, c + dc));
      const cell = sl.cells[nr] && sl.cells[nr][nc];
      if ((nr === r && nc === c) || !cell || !cell.q) return;
      trail.length = 0;
      st.sel = cell.q;
      st.det = false;
      st.term = null;
      rebuild();
      ensureVisible(cell.id);
    }
    /** [ ] — по пути клетки: назад к средней клетке её окна (из чего считается), вперёд — к той, куда она идёт. */
    function along(dir) {
      const id = qid(st.sel);
      const cand = (dir < 0 ? preds(p, id) : succs(p, id)).filter((x) => /^(x|z|a|p|h|o|L)\b/.test(x) && els[x]);
      if (!cand.length) return;
      const nx = cand[Math.floor((cand.length - 1) / 2)];
      const q = qOfId(nx);
      if (q) select(q);
    }
    function ensureVisible(id) {
      const at = els[id];
      const sl = at && lay.slices[at.sid];
      if (!sl) return;
      const q = projector(cam, W, Hh)(cellPos(sl, at.r, at.c));
      if (q.z < 0.6 || q.x < 30 || q.x > W - 60 || q.y < 40 || q.y > Hh - 40) flyTo(camFor());
    }
    /* ---- «Пошагово»: произведения разбора по одному, с накопленной суммой */
    let stl = null;
    function startSteps() {
      if (!DET || DET.terms.length < 2) return;
      const stages = DET.terms.map((tm, k) => ({
        key: 'tm' + k, label: tm.a, dur: 1.1,
        detail: X.termOf(tm.a, tm.b, tm.show ? fmt(tm.av) + ' · ' + fmt(tm.bv) + ' = ' + fmt(tm.v) : '?'),
      }));
      stepBox.hidden = false;
      if (!stl) {
        stl = MC.anim.timeline({
          host: stepBox, keyHost: stepBox, autoplay: false, stages,
          paint: (sx) => {
            if (stepBox.hidden || !stl || stl._idx === sx.index) return;
            stl._idx = sx.index;
            st.term = sx.index;
            st.upto = sx.index;
            build();
          },
        });
        stepBox.append(stl.el);
      } else stl.setStages(stages);
      stl._idx = -1;
      st.term = 0;
      st.upto = 0;
      build();
      flyTo(camFor());
      stl.seek(0);
      stl.play(true);
    }
    function stopSteps() {
      st.upto = null;
      if (stepBox.hidden) return;
      stepBox.hidden = true;
      if (stl) stl.pause();
    }
    /* ---- шкала цвета и гистограмма */
    function drawLegend() {
      const L = st.focus && M.byKey[st.focus];
      const mx = L && L.show && levelOf() === 1 ? scaleOf[st.focus] : null;
      legend.replaceChildren(
        H('span', { class: 'c3-lg-bar' }),
        H('span', { class: 'c3-lg-t' }, H('span', null, mx != null ? '−' + fmt(mx) : X.legend.neg), H('span', null, '0'), H('span', null, mx != null ? '+' + fmt(mx) : X.legend.pos)),
        H('span', { class: 'c3-lg-u' }, H('i', { class: 'c3-lg-q' }, '?'), X.legend.unk),
      );
      legend.title = X.legend.rel;
      // шкала — для обзора и слоя; ближе (клетка, разбор, «Проход») она только закрывала бы карты
      legend.hidden = levelOf() >= 2 || !!st.pass;
    }
    function histEl(L) {
      const vals = [];
      L.slices.forEach((sl) => { if (!sl.aux) sl.cells.forEach((row) => row.forEach((c) => vals.push(c.v))); });
      const hg = hist(vals, 12);
      if (!hg || hg.total < 3) return null;
      const Wd = 300;
      const Hd = 56;
      const bw = Wd / hg.bins.length;
      const mxn = Math.max(1, ...hg.bins.map((b) => b.n));
      const sv = SV('svg', { class: 'c3-hist', viewBox: '0 0 ' + Wd + ' ' + (Hd + 16), role: 'img', 'aria-label': X.hist });
      hg.bins.forEach((b, k) => {
        const h = (b.n / mxn) * Hd;
        const r = SV('rect', { x: (k * bw + 1).toFixed(1), y: (Hd - h).toFixed(1), width: Math.max(1, bw - 2).toFixed(1), height: h.toFixed(1), class: 'c3-hb ' + (b.b <= 0 ? 'neg' : b.a >= 0 ? 'pos' : 'mid') });
        const t = SV('title');
        t.textContent = fmt(b.a) + ' … ' + fmt(b.b) + ': ' + X.histN(b.n);
        r.append(t);
        sv.append(r);
      });
      if (hg.lo < 0 && hg.hi > 0) {
        const x0 = ((0 - hg.lo) / (hg.hi - hg.lo)) * Wd;
        sv.append(SV('line', { class: 'c3-h0', x1: x0.toFixed(1), x2: x0.toFixed(1), y1: 0, y2: Hd }));
      }
      const lab = (x, anchor, text) => {
        const t = SV('text', { x, y: Hd + 13, 'text-anchor': anchor, class: 'c3-hl' });
        t.textContent = text;
        return t;
      };
      sv.append(lab(0, 'start', fmt(hg.lo)), lab(Wd, 'end', fmt(hg.hi)));
      return H('div', { class: 'c3-histw' }, H('div', { class: 'c3-muted' }, X.hist), sv);
    }

    /* ---- управление мышью, пальцами, клавишами */
    const ptrs = new Map();
    let drag = null;
    const now = () => (root.performance ? root.performance.now() : Date.now());
    svg.addEventListener('contextmenu', (e) => e.preventDefault());
    svg.addEventListener('pointerdown', (e) => {
      armed = true;
      hint.hidden = true;
      svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      drag = { x: e.clientX, y: e.clientY, moved: 0, pan: e.shiftKey || e.button === 2 || e.button === 1, t: now(), target: e.target };
    });
    svg.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return hover(e);
      const prev = ptrs.get(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        // два пальца: щипок — приближение, сдвиг середины — перенос
        const [a, b] = [...ptrs.values()];
        const pa = prev;
        const other = [...ptrs.entries()].find(([k]) => k !== e.pointerId)[1];
        const d0 = Math.hypot(pa.x - other.x, pa.y - other.y);
        const d1 = Math.hypot(a.x - b.x, a.y - b.y);
        if (d0 > 0 && d1 > 0) cam.dist = clampDist(cam.dist * (d0 / d1));
        pan((e.clientX - pa.x) / 2, (e.clientY - pa.y) / 2);
        if (drag) drag.moved += 10;
        paint();
        return undefined;
      }
      if (!drag) return undefined;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved < 4) return undefined;
      if (anim) {
        root.cancelAnimationFrame(anim);
        anim = null;
        spread = Object.assign({}, spreadT);
        relayout();
      }
      if (drag.pan || e.shiftKey) pan(dx, dy);
      else {
        cam.yaw -= dx * 0.008;
        cam.pitch = Math.max(-1.35, Math.min(1.35, cam.pitch + dy * 0.008));
      }
      tip.hidden = true;
      paint();
      return undefined;
    });
    const up = (e) => {
      const was = ptrs.has(e.pointerId);
      ptrs.delete(e.pointerId);
      if (!was || !drag) return;
      const dr = drag;
      if (ptrs.size === 0) drag = null;
      if (dr.moved < 5 && e.type === 'pointerup') click(dr.target, e);
    };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('pointerleave', () => {
      tip.hidden = true;
      hoverCells(null);
    });
    stage.addEventListener('mouseleave', () => { armed = false; });
    svg.addEventListener('dblclick', (e) => {
      const id = e.target && e.target.getAttribute && e.target.getAttribute('data-id');
      if (!id || e.target.dataset.det) return;
      const key = layerOfId(id);
      if (M.byKey[key]) focusLayer(key);
    });
    svg.addEventListener('wheel', (e) => {
      const isFs = box.classList.contains('is-fs');
      if (!armed && !isFs && !e.ctrlKey) {
        hint.hidden = false;
        clearTimeout(hint._t);
        hint._t = setTimeout(() => { hint.hidden = true; }, 1600);
        return;
      }
      e.preventDefault();
      zoomAt(Math.exp(e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016)), e);
    }, { passive: false });
    const clampDist = (v) => Math.max(1.6, Math.min(600, v));
    function pan(dx, dy) {
      const { r, u } = basis(cam);
      const k = (cam.dist * Math.tan(FOV / 2) * 2) / Hh;
      cam.tx += (-dx * r[0] + dy * u[0]) * k;
      cam.ty += (-dx * r[1] + dy * u[1]) * k;
      cam.tz += (-dx * r[2] + dy * u[2]) * k;
    }
    function zoom(f) {
      if (!cam) return;
      cam.dist = clampDist(cam.dist * f);
      paint();
    }
    /** Приближение к точке под указателем: цель камеры сдвигается к ней. */
    function zoomAt(f, e) {
      const r = svg.getBoundingClientRect();
      const mx = (e.clientX - r.left) * (W / (r.width || W)) - W / 2;
      const my = (e.clientY - r.top) * (Hh / (r.height || Hh)) - Hh / 2;
      const nd = clampDist(cam.dist * f);
      const k = (1 - nd / cam.dist);
      pan(-mx * k, -my * k);
      cam.dist = nd;
      paint();
    }
    /** Наведение на клетку сети: подсветить клетки, из которых она считается и на которые влияет (без перестройки). */
    function hoverCells(id) {
      if (id === hovId) return;
      hovSet.forEach((x) => x.classList.remove('hov'));
      hovSet = [];
      hovId = id;
      if (!id || st.det || !polyOf[id] || /^xp:/.test(id)) return;
      preds(p, id).concat(succs(p, id)).forEach((x) => {
        const e0 = polyOf[x];
        if (e0) {
          e0.classList.add('hov');
          hovSet.push(e0);
        }
      });
    }
    function hover(e) {
      const t = e.target;
      const id = t && t.getAttribute && t.getAttribute('data-id');
      const name = id ? t.dataset.name || '' : '';
      const val = id ? t.dataset.val || '' : '';
      hoverCells(id && !t.dataset.det ? id : null);
      if (!id || (!name && !val)) {
        tip.hidden = true;
        return;
      }
      const where = t.dataset.det ? (t.dataset.src ? whereOf(t.dataset.src, d, lang) : '') : whereOf(id, d, lang);
      const r = stage.getBoundingClientRect();
      tip.hidden = false;
      tip.replaceChildren(H('b', null, (name ? name + ' = ' : '') + val), where ? H('span', { class: 'c3-tip-w' }, where) : null);
      tip.style.left = Math.max(4, Math.min(r.width - 230, e.clientX - r.left + 12)) + 'px';
      tip.style.top = Math.min(r.height - 50, e.clientY - r.top + 14) + 'px';
    }
    function click(target, e) {
      const id = target && target.getAttribute && target.getAttribute('data-id');
      if (!id) return;
      if (target.dataset.det) {
        // уровень «множитель»: произведение — подсветить оба множителя
        if (target.dataset.term != null && target.dataset.term !== '') {
          const k = +target.dataset.term;
          if (!stepBox.hidden) stopSteps();
          st.term = st.term === k ? null : k;
          rebuild();
          flyTo(camFor());
        } else if (target.dataset.src && !/^(xp|y):/.test(target.dataset.src)) drill(target.dataset.src);
        return;
      }
      if (/^(xp|y):/.test(id)) return;
      const q = qOfId(id);
      if (!q) return;
      if (e && e.detail >= 2) return;
      select(q);
    }
    svg.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      let ok = true;
      const sh = e.shiftKey;
      const arrow = /^Arrow/.test(k);
      if (arrow && !sh && st.det && DET && DET.terms.length && (k === 'ArrowLeft' || k === 'ArrowRight')) {
        // в разборе ← → — соседнее произведение
        const n = DET.terms.length;
        const cur = st.term == null ? (k === 'ArrowRight' ? -1 : n) : st.term;
        if (!stepBox.hidden) stopSteps();
        st.term = (cur + (k === 'ArrowRight' ? 1 : -1) + n) % n;
        rebuild();
        if (levelOf() === 4) flyTo(camFor());
      } else if (arrow && !sh && st.sel && !st.det && !st.pass) {
        moveSel(k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0, k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0);
      } else if ((k === '[' || k === 'PageUp' || k === ']' || k === 'PageDown') && st.sel && !st.det) along(k === '[' || k === 'PageUp' ? -1 : 1);
      else if (k === 'Enter' && st.sel && !st.det && DET) explode(true);
      else if (k === 'Backspace' && trail.length) goBack();
      else if (k === 'ArrowLeft') sh ? pan(40, 0) : (cam.yaw += 0.08);
      else if (k === 'ArrowRight') sh ? pan(-40, 0) : (cam.yaw -= 0.08);
      else if (k === 'ArrowUp') sh ? pan(0, 40) : (cam.pitch = Math.min(1.35, cam.pitch + 0.06));
      else if (k === 'ArrowDown') sh ? pan(0, -40) : (cam.pitch = Math.max(-1.35, cam.pitch - 0.06));
      else if (k === '+' || k === '=') cam.dist = clampDist(cam.dist / 1.2);
      else if (k === '-' || k === '_') cam.dist = clampDist(cam.dist * 1.2);
      else if (k === '0') goTo(0);
      else if (k === 'Escape') {
        if (levelOf() === 0) ok = false;
        else levelUp();
      } else if (k === 'f' || k === 'F' || k === 'а' || k === 'А') {
        if (fs) fs.toggle();
      } else ok = false;
      if (ok) {
        e.preventDefault();
        e.stopPropagation();
        paint();
      }
    });

    /* ---- фазы, итерации, проход по слоям */
    let tl = null;
    function drawBar() {
      phaseSeg.replaceChildren(...PHASES.map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === st.phase) }, X.phase[k]);
        b.addEventListener('click', () => {
          st.phase = k;
          pref.phase = k;
          save();
          if (st.sel && !layerPresent(qid(st.sel))) st.sel = null;
          if (st.focus && !M.byKey[st.focus]) st.focus = null;
          st.det = false;
          st.term = null;
          trail.length = 0;
          stopPass();
          drawBar();
          rebuild();
          if (st.focus && !M.byKey[st.focus]) goTo(0);
          else flyTo(camFor());
        });
        return b;
      }));
      const n = U();
      iterSeg.hidden = n < 2;
      iterSeg.replaceChildren(...R(n).map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === st.t) }, 't = ' + k);
        b.addEventListener('click', () => { st.t = k; drawBar(); rebuild(); });
        return b;
      }));
    }
    const layerPresent = (id) => {
      const Mx = model(p, Math.min(st.t, U() - 1), st.phase, known(), lang);
      return !!Mx.byKey[layerOfId(id)];
    };
    function stopPass() {
      st.pass = null;
      st.win = null;
      passB.setAttribute('aria-pressed', 'false');
      passBox.hidden = true;
      if (tl) tl.pause();
    }
    passB.addEventListener('click', () => {
      if (!passBox.hidden) {
        stopPass();
        rebuild();
        return;
      }
      passB.setAttribute('aria-pressed', 'true');
      passBox.hidden = false;
      const stages = passStages(p, Math.min(st.t, U() - 1), st.phase, lang).map((x) => Object.assign({}, x, { label: x.label }));
      st.sel = null;
      st.det = false;
      st.term = null;
      st.focus = null;
      trail.length = 0;
      stopSteps();
      retarget();
      // все клетки операции (для камеры, которая стоит, пока операция та же)
      const grpAll = {};
      stages.forEach((S) => { (grpAll[S.grp] = grpAll[S.grp] || new Set()); S.ids.forEach((x) => grpAll[S.grp].add(x)); });
      /** Рамки окна шага: окно по срезам входа (или карты A) и клетка результата. */
      const framesOf = (S) => {
        if (!S || !S.win || !S.sel) return null;
        const by = {};
        S.win.forEach((id) => {
          const [sid, r, c] = slot(id, d);
          const b = by[sid] || (by[sid] = { sid, r0: r, r1: r, c0: c, c1: c });
          b.r0 = Math.min(b.r0, r); b.r1 = Math.max(b.r1, r); b.c0 = Math.min(b.c0, c); b.c1 = Math.max(b.c1, c);
        });
        const [osid, orr, occ] = slot(S.sel, d);
        return { boxes: Object.values(by), out: { sid: osid, r: orr, c: occ } };
      };
      if (!tl) {
        tl = MC.anim.timeline({
          host: passBox, keyHost: passBox, autoplay: false, stages,
          paint: (sx) => {
            const S = tl ? tl._stages[sx.index] : null;
            if (!S || passBox.hidden) return;
            if (tl._idx !== sx.index) {
              const prevS = tl._idx >= 0 ? tl._stages[tl._idx] : null;
              tl._idx = sx.index;
              const moved = !st.pass || st.pass.grp !== S.grp;
              st.pass = { ids: S.ids, sel: S.sel, grp: S.grp, all: [...(tl._grp[S.grp] || [])] };
              const cur = framesOf(S);
              // окно скользит от прошлого места, если шаг той же операции
              st.win = cur ? { cur, prev: prevS && prevS.grp === S.grp ? framesOf(prevS) : null, e: reduce ? 1 : 0 } : null;
              build();
              if (moved) {
                const c = passCam();
                if (c) flyTo(c);
              }
            }
            if (st.win && st.win.prev) {
              const e = reduce ? 1 : MC.anim.ease(Math.min(1, (sx.u || 0) / 0.4));
              if (e !== st.win.e) {
                st.win.e = e;
                if (!anim) paint();
              }
            }
          },
        });
        passBox.append(tl.el);
      } else tl.setStages(stages);
      tl._stages = stages;
      tl._grp = grpAll;
      tl._idx = -1;
      build();
      flyTo(camFor());
      tl.seek(0);
      tl.play(true);
    });

    /* ---- запуск */
    function start() {
      size();
      retarget();
      spread = Object.assign({}, spreadT);
      M = model(p, Math.min(st.t, U() - 1), st.phase, known(), lang);
      fitHome();
      cam = Object.assign({}, camHome);
      drawBar();
      build();
    }
    let started = false;
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      save();
      if (el.open) {
        if (!started) {
          started = true;
          root.requestAnimationFrame(start);
        } else {
          size();
          rebuild();
        }
      }
    });
    if (el.open) {
      started = true;
      root.requestAnimationFrame(() => (el.isConnected ? start() : root.setTimeout(start, 60)));
    }
    let ro = null;
    let lastW = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = stage.clientWidth;
        if (!built || Math.abs(w - lastW) < 8) return;
        lastW = w;
        const was = vert;
        size();
        if (was !== vert) {
          retarget();
          spread = Object.assign({}, spreadT);
          build();
        } else relayout();
        fitHome();
        if (was !== vert || levelOf() === 0) cam = st.pass ? passCam() || camFor() : camFor();
        paint();
      });
      ro.observe(stage);
    }
    return {
      el,
      update(key) {
        if (!started || !el.open) return;
        const q = V().phaseOfKey(key, U());
        if (q && !st.sel && !st.focus && passBox.hidden) {
          st.phase = q.phase;
          st.t = Math.min(q.t, U() - 1);
          drawBar();
        }
        rebuild();
      },
      destroy() {
        if (anim) root.cancelAnimationFrame(anim);
        if (tl) tl.pause();
        if (ro) ro.disconnect();
      },
    };
  }

  MC.cnn3D = { model, layout, chain, preds, succs, rays, detail, passStages, overview, transitions, whereOf, hist, floorOf, THK, eyeOf, basis, projector, fitDist, fitCam, overviewCam, faceCam, rectCorners, cornersOf, cellPos, slot, qid, plain, mount, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
