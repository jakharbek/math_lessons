/**
 * Тренажёр «Свёрточная сеть», раздел «Тест CNN»: своё изображение проходит слои свёрточной сети, и видно, что делает
 * каждый слой и каждое свойство (ядро, шаг, отступ, активация, пулинг).
 *
 * Чистая часть работает и в Node (тест cnntrainer.test.js):
 *   образцы SAMPLES → sample(id, N) (RGBA), fromImage(img, H, W, ch, inv) → тензор {C, H, W, d};
 *   conv / act / pool — те же формулы и тот же порядок сложения, что в движке MC.nnArch.cnn.forward;
 *   classicSpec / taskSpec → run(spec, X): стадии с картами, статистикой, полем зрения, параметрами и умножениями;
 *   regionBack — поле зрения клетки на всех картах выше, cellChain — как посчитана клетка, explain / diff — пояснения.
 * Интерфейс — mount(host, o); раздел страницы <div id="cn-test"> подключается сам по pageready, карточка задачи
 * получает ссылку cardLink(p, ctx), а ядра открытой задачи приходят через setProblem(p).
 */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const doc = root.document;

  /* ================================================================== тексты */
  const TXT = {
    ru: {
      img: 'Изображение', samples: 'Образцы', upload: 'Загрузить файл', draw: 'Нарисовать', clear: 'Очистить',
      brush: 'Кисть', thin: 'тонкая', thick: 'толстая',
      dropHint: 'Перетащите изображение сюда или вставьте его из буфера (Ctrl+V).',
      priv: 'Изображение обрабатывается только в вашем браузере и никуда не отправляется.',
      badFile: 'Не удалось прочитать файл как изображение.', drawHint: 'Рисуйте мышью или пальцем — сеть пересчитывается сразу.',
      size: 'Размер входа', color: 'Каналы', gray: 'серый, 1 канал', rgb: 'цвет, 3 канала', invert: 'Инвертировать яркость',
      orig: 'Исходное', fileN: (n) => 'Файл: ' + n, drawn: 'Рисунок',
      S: { house: 'Домик', digit: 'Цифра 7', letter: 'Буква А', stripes: 'Полосы', ring: 'Кольцо', shapes: 'Фигуры', checker: 'Шахматка', smile: 'Смайлик' },
      net: 'Сеть', src: 'Ядра', classic: 'классические фильтры', task: 'из задачи',
      taskOff: 'Откройте задачу выше и нажмите «Тест CNN» в её карточке — здесь появятся её ядра.',
      taskInfo: (o) => 'Ядра ' + o.shape + ' и сдвиги — из условия задачи «' + o.title + '»: шаг ' + o.s + ', отступ ' + o.p + ', активация — ' + o.act + ', пулинг — ' + o.pool + '. ' +
        (o.C === 2 ? 'Два канала входа — красный и зелёный каналы изображения' : 'Вход — яркость изображения') + ', переведённая в диапазон входов задачи от ' + o.lo + ' до ' + o.hi + '.',
      l1: 'Слой 1', l2: 'Слой 2', on2: 'Второй свёрточный слой', kernels: 'Ядра', custom: 'Своё ядро', maxK: 'не больше 6 ядер',
      stride: 'Шаг', pad: 'Отступ', act: 'Активация', pool: 'Пулинг', none: 'нет', max: 'max 2×2', avg: 'среднее 2×2',
      ACT: { id: 'нет', relu: 'ReLU', sig: 'σ', tanh: 'tanh' },
      pal: 'Цвет карт', palSign: 'знак', palGray: 'яркость', scale: 'Шкала', scMap: 'своя у карты', scLayer: 'общая у слоя',
      legSign: 'синий — число > 0, оранжевый — < 0, фон — 0', legGray: 'светлее — больше',
      K: {
        vedge: ['Вертикальные края', 'Собель поперёк: слева −1, −2, −1, справа +1, +2, +1. Отклик > 0, где справа светлее, чем слева, < 0 — где темнее; на ровном месте 0.'],
        hedge: ['Горизонтальные края', 'Собель вдоль: сверху −1, −2, −1, снизу +1, +2, +1. Отклик > 0, где снизу светлее, чем сверху.'],
        diag: ['Диагональ ↗', 'Плюс в правом верхнем углу окна, минус в левом нижнем: отклик > 0, где к правому верху светлее, — так ядро находит наклонные края.'],
        adiag: ['Диагональ ↖', 'Плюс в левом верхнем углу окна, минус в правом нижнем: отклик > 0, где к левому верху светлее, — наклонные края другого направления.'],
        outline: ['Контур', 'Центр × 8 минус восемь соседей: на ровном месте 0, на линии, точке и крае — сильный отклик. Находит очертания.'],
        blur: ['Размытие', 'Среднее девяти пикселей окна: сглаживает мелкие детали и шум, никакой узор не ищет.'],
        sharpen: ['Резкость', 'Центр × 5 минус четыре соседа: усиливает перепады яркости, ровные места не меняет.'],
        emboss: ['Тиснение', 'Справа снизу плюс, слева сверху минус: изображение выглядит выдавленным, будто свет падает из угла.'],
        ident: ['Тождественное', 'Единица в центре: карта повторяет вход. Свёртка сама ничего не ищет — всё решают числа ядра.'],
        custom: ['Своё ядро', 'Числа задаёте вы: поменяйте знаки или поставьте единицы в строку и посмотрите, как меняется карта.'],
      },
      K2: {
        all: ['Все признаки', 'Срез «размытие» на каждой карте слоя 1: клетка — сумма всех признаков рядом. Где много краёв любого вида — ярко.'],
        corner: ['Оба края рядом', 'Размытые вертикальные и горизонтальные края складываются, а сдвиг b = −1 отнимает порог: после ReLU остаются места, где рядом есть края обоих направлений, — углы и наклонные линии (наклонный край немного и вертикальный, и горизонтальный). Так нейрон делает «И» из двух признаков.'],
        vh: ['Вертикальные − горизонтальные', 'Срез с +1 в центре на карте вертикальных краёв и с −1 на карте горизонтальных: синий — вертикальный край, оранжевый — горизонтальный.'],
      },
      needVH: 'нужны ядра «Вертикальные края» и «Горизонтальные края» в слое 1',
      filt: (f) => 'фильтр ' + f, chan: (c) => 'канал ' + c, chN: { gray: ['яркость'], rgb: ['R', 'G', 'B'], rg: ['R', 'G'] }, colorT: 'цвет',
      stage: { input: 'Вход', conv: (l) => 'Свёртка, слой ' + l, act: (f) => 'Активация ' + f, pool: (t) => (t === 'max' ? 'Max-пулинг' : 'Средний пулинг'), gap: 'Что увидела сеть' },
      op: { conv: (k, s, p) => 'свёртка ' + k + '×' + k + ', шаг ' + s + (p ? ', отступ ' + p : ''), pool: (t) => (t === 'max' ? 'max 2×2' : 'среднее 2×2'), gap: 'среднее по карте' },
      badge: { shape: 'форма', params: 'параметров', rf: 'поле зрения', mults: 'умножений' },
      looks: 'Что ищут ядра', range: (a, b) => 'от ' + a + ' до ' + b,
      kerWord: (n) => plural(n, 'ядро', 'ядра', 'ядер'),
      ex: {
        input: (o) => 'Изображение уменьшено до ' + o.H + '×' + o.W + ' пикселей' + (o.C === 3 ? ' в трёх каналах R, G, B' : o.C === 2 ? ' в двух каналах R и G' : '') + (o.inv ? ', яркость перевёрнута' : '') +
          ': 0 — чёрный, 1 — белый. Для сети это просто ' + (o.C > 1 ? o.C + ' таблицы' : 'таблица') + ' из ' + o.n + ' чисел — ни линий, ни предметов она пока не знает.',
        conv: (o) => o.F + ' ' + o.kw + ' ' + o.k + '×' + o.k + (o.F === 1 ? ' проходит' : ' проходят') + ' по входу с шагом ' + o.s + (o.p ? ' и нулевым отступом ' + o.p : ' без отступа') +
          ': каждая клетка карты — сумма ' + o.terms + ' произведений окна на ядро плюс сдвиг. Размер карты: (' + o.H + ' + 2·' + o.p + ' − ' + o.k + ') / ' + o.s + ' + 1 = ' + o.Ho +
          (o.F > 1 ? '. Сильнее всего откликнулось ядро «' + o.top + '» (до ' + o.topMax + ')' : '. Наибольший отклик — ' + o.topMax) + '; где узора ядра нет, отклик около 0.',
        conv2: (o) => 'Ядро второго слоя не плоское: у него ' + o.C + ' ' + plural(o.C, 'срез', 'среза', 'срезов') + ' ' + o.k + '×' + o.k + ' — по одному на каждую карту слоя 1, поэтому клетка — сумма ' + o.terms +
          ' произведений сразу по всем картам плюс сдвиг. Так из простых признаков (края) складываются сложные — углы и сочетания. Отступ ' + o.p + ' сохраняет размер ' + o.Ho + '×' + o.Wo + '.',
        relu: (o) => 'ReLU оставил положительные отклики и обнулил ' + o.zero + ' клеток: отрицательный отклик значит «узор наоборот» (например, переход из светлого в тёмное вместо тёмного в светлое), и сеть его отбрасывает. Карта стала ответом на вопрос «где узор есть».',
        sig: () => 'σ перевела каждое число в интервал (0; 1): 0 стал 0,5, сильные положительные отклики — около 1, сильные отрицательные — около 0. Ничего не обнулено, но «ровное место» теперь 0,5, а не 0.',
        tanh: () => 'tanh сжала отклики в интервал (−1; 1): знак остался, а большие по модулю числа упёрлись в ±1 — сильный и очень сильный отклик почти не различаются.',
        pool: (o) => (o.type === 'max'
          ? 'Из каждого окна 2×2 (шаг ' + o.ps + ') осталось наибольшее число: ' + o.H + '×' + o.W + ' → ' + o.Ho + '×' + o.Wo + ', клеток в ' + o.ratio + ' раза меньше. Сильные отклики сохранились (максимум ' + o.m1 + ' → ' + o.m2 + '), а сдвиг узора на пиксель внутри окна результат не меняет — так сеть становится устойчивее к мелким сдвигам.'
          : 'Каждое окно 2×2 (шаг ' + o.ps + ') заменено средним: ' + o.H + '×' + o.W + ' → ' + o.Ho + '×' + o.Wo + ', клеток в ' + o.ratio + ' раза меньше. Карта сглажена, острые пики стали ниже (максимум ' + o.m1 + ' → ' + o.m2 + ').'),
        gap: (o) => 'Последний шаг — глобальное среднее: каждую карту сеть сводит к одному числу — «сколько этого признака на изображении». ' + (o.F > 1 ? 'Больше всего — «' + o.top + '» (' + o.v + '). ' : '') +
          'Эти ' + o.F + ' ' + o.nw + ' и пошли бы в полносвязный слой, который решает, что на изображении.',
        rf: (o) => 'Клетка последней карты видит участок входа ' + o.rf + '×' + o.rf + ' пикселей — это её поле зрения (' + o.share + ' ширины изображения).',
        numW: (n) => plural(n, 'число', 'числа', 'чисел'),
        biasNeg: (o) => ' У ядра «' + o.name + '» сдвиг ' + o.b + ': почти вся его карта ниже нуля, выше нуля — только там, где отклик сильнее порога; ReLU оставит именно эти места.',
      },
      chg: 'Что изменилось',
      prop: { sample: 'Изображение', size: 'Размер входа', color: 'Каналы', invert: 'Инверсия', src: 'Ядра', k1: 'Ядра слоя 1', custom: 'Своё ядро', s1: 'Шаг', p1: 'Отступ', act1: 'Активация слоя 1', pool1: 'Пулинг слоя 1', l2: 'Второй слой', k2: 'Ядра слоя 2', act2: 'Активация слоя 2', pool2: 'Пулинг слоя 2' },
      onOff: ['выкл.', 'вкл.'],
      dShape: (n, a, b) => n + ': ' + a + ' → ' + b + '.', dRf: (a, b) => 'Поле зрения клетки последней карты: ' + a + ' → ' + b + '.',
      dMul: (a, b) => 'Умножений на изображение: ' + a + ' → ' + b + '.', dZero: (n, a, b) => n + ': нулей ' + a + ' → ' + b + '.',
      dMax: (n, a, b) => n + ': наибольшее число ' + a + ' → ' + b + '.', dSame: 'Форма карт та же — изменились числа на картах.',
      insp: {
        h: 'Клетка под указателем', hint: 'Наведите на клетку любой карты (на телефоне — нажмите): здесь появится, как она посчитана, а на картах выше рамкой — её поле зрения. Щелчок закрепляет клетку, повторный — снимает.',
        cell: (r, c) => 'строка ' + r + ', столбец ' + c, win: 'Окно', ker: 'Ядро', prod: 'Произведения', sum: 'Сумма произведений', bias: 'сдвиг b',
        padZ: 'пунктир — нулевой отступ', poolWin: 'Окно пулинга 2×2', pick: 'наибольшее', mean: 'среднее четырёх', pix: 'Пиксель входа',
        rf: (o) => 'Поле зрения на входе: строки ' + o.r0 + '–' + o.r1 + ', столбцы ' + o.q0 + '–' + o.q1 + ' (' + o.h + '×' + o.w + ')', close: 'Закрыть',
        chSum: 'Сумма по каналам', perCh: (c) => 'срез ' + c,
      },
      anim: { play: 'Как ядро скользит', pause: 'Пауза', step: 'Следующее окно', stop: 'Стоп', speed: 'Скорость', pos: (n, N, r, c) => 'Окно ' + n + ' из ' + N + ': строка ' + r + ', столбец ' + c },
      sum: { h: 'Слои сети', layer: 'Слой', out: 'Выход', params: 'Параметры', rf: 'Поле зрения', mults: 'Умножений', total: 'Всего' },
      gapH: 'Сколько каждого признака на изображении (среднее по карте)', where: 'Щёлкните строку — покажу, где этот признак сильнее всего.',
      tp: {
        head: (H, W) => 'Сеть задачи целиком: изображение, уменьшенное до ' + H + '×' + W,
        note: (o) => 'Так видит ваше изображение сеть задачи: ' + o.n + ' пикселей, яркость переведена в диапазон входов задачи от ' + o.lo + ' до ' + o.hi + '. Ядра, сдвиги и выходной слой — из условия; сеть не обучали на изображениях, поэтому ŷ — не ответ «что на картинке», а то, как числа проходят через все слои.',
        x: 'Вход X', z: 'Свёртка Z', a: 'Активация A', p: 'Пулинг P', h: 'Вектор h', yh: 'Выход ŷ',
      },
      link: 'Тест CNN: ядра этой задачи на своём изображении', small: 'Карта получилась меньше окна: уменьшите шаг, добавьте отступ, уберите пулинг или увеличьте вход.',
    },
    en: {
      img: 'Image', samples: 'Samples', upload: 'Upload a file', draw: 'Draw', clear: 'Clear',
      brush: 'Brush', thin: 'thin', thick: 'thick',
      dropHint: 'Drag an image here or paste it from the clipboard (Ctrl+V).',
      priv: 'The image is processed only in your browser and is not sent anywhere.',
      badFile: 'The file could not be read as an image.', drawHint: 'Draw with the mouse or a finger — the network recomputes at once.',
      size: 'Input size', color: 'Channels', gray: 'grey, 1 channel', rgb: 'colour, 3 channels', invert: 'Invert brightness',
      orig: 'Original', fileN: (n) => 'File: ' + n, drawn: 'Drawing',
      S: { house: 'House', digit: 'Digit 7', letter: 'Letter A', stripes: 'Stripes', ring: 'Ring', shapes: 'Shapes', checker: 'Checkerboard', smile: 'Smiley' },
      net: 'Network', src: 'Kernels', classic: 'classic filters', task: 'from the problem',
      taskOff: 'Open a problem above and press “CNN test” in its card — its kernels will appear here.',
      taskInfo: (o) => 'The kernels ' + o.shape + ' and the biases are from the problem “' + o.title + '”: stride ' + o.s + ', padding ' + o.p + ', activation: ' + o.act + ', pooling: ' + o.pool + '. ' +
        (o.C === 2 ? 'The two input channels are the red and green channels of the image' : 'The input is the brightness of the image') + ', moved into the range of the problem’s inputs from ' + o.lo + ' to ' + o.hi + '.',
      l1: 'Layer 1', l2: 'Layer 2', on2: 'Second convolutional layer', kernels: 'Kernels', custom: 'Own kernel', maxK: 'at most 6 kernels',
      stride: 'Stride', pad: 'Padding', act: 'Activation', pool: 'Pooling', none: 'none', max: 'max 2×2', avg: 'mean 2×2',
      ACT: { id: 'none', relu: 'ReLU', sig: 'σ', tanh: 'tanh' },
      pal: 'Map colours', palSign: 'sign', palGray: 'brightness', scale: 'Scale', scMap: 'own for each map', scLayer: 'shared by the layer',
      legSign: 'blue — a number > 0, orange — < 0, background — 0', legGray: 'lighter — bigger',
      K: {
        vedge: ['Vertical edges', 'Sobel across: −1, −2, −1 on the left, +1, +2, +1 on the right. The response is > 0 where the right is lighter than the left, < 0 where it is darker, 0 on a flat area.'],
        hedge: ['Horizontal edges', 'Sobel down: −1, −2, −1 on top, +1, +2, +1 at the bottom. The response is > 0 where the bottom is lighter than the top.'],
        diag: ['Diagonal ↗', 'Plus in the upper right corner of the window, minus in the lower left: the response is > 0 where it gets lighter towards the upper right — this is how the kernel finds slanted edges.'],
        adiag: ['Diagonal ↖', 'Plus in the upper left corner of the window, minus in the lower right: the response is > 0 where it gets lighter towards the upper left — slanted edges of the other direction.'],
        outline: ['Outline', 'The centre × 8 minus the eight neighbours: 0 on a flat area, a strong response on a line, a dot or an edge. Finds outlines.'],
        blur: ['Blur', 'The mean of the nine pixels of the window: smooths out small details and noise, looks for no pattern at all.'],
        sharpen: ['Sharpen', 'The centre × 5 minus four neighbours: strengthens changes of brightness, leaves flat areas as they are.'],
        emboss: ['Emboss', 'Plus at the lower right, minus at the upper left: the image looks pressed out, as if lit from a corner.'],
        ident: ['Identity', 'A one in the centre: the map repeats the input. Convolution looks for nothing by itself — the numbers of the kernel decide everything.'],
        custom: ['Own kernel', 'You set the numbers: change the signs or put ones in a row and see how the map changes.'],
      },
      K2: {
        all: ['All features', 'A “blur” slice on every map of layer 1: a cell is the sum of all features nearby. Where there are many edges of any kind, it is bright.'],
        corner: ['Both edges together', 'The blurred vertical and horizontal edges are added, and the bias b = −1 subtracts a threshold: after ReLU only the places with edges of both directions nearby remain — corners and slanted lines (a slanted edge is a bit vertical and a bit horizontal). This is how a neuron makes an “AND” of two features.'],
        vh: ['Vertical − horizontal', 'A slice with +1 in the centre on the map of vertical edges and −1 on the map of horizontal edges: blue is a vertical edge, orange a horizontal one.'],
      },
      needVH: 'needs the kernels “Vertical edges” and “Horizontal edges” in layer 1',
      filt: (f) => 'filter ' + f, chan: (c) => 'channel ' + c, chN: { gray: ['brightness'], rgb: ['R', 'G', 'B'], rg: ['R', 'G'] }, colorT: 'colour',
      stage: { input: 'Input', conv: (l) => 'Convolution, layer ' + l, act: (f) => 'Activation ' + f, pool: (t) => (t === 'max' ? 'Max pooling' : 'Mean pooling'), gap: 'What the network saw' },
      op: { conv: (k, s, p) => 'convolution ' + k + '×' + k + ', stride ' + s + (p ? ', padding ' + p : ''), pool: (t) => (t === 'max' ? 'max 2×2' : 'mean 2×2'), gap: 'mean of the map' },
      badge: { shape: 'shape', params: 'parameters', rf: 'field of view', mults: 'multiplications' },
      looks: 'What the kernels look for', range: (a, b) => 'from ' + a + ' to ' + b,
      kerWord: (n) => (n === 1 ? 'kernel' : 'kernels'),
      ex: {
        input: (o) => 'The image is reduced to ' + o.H + '×' + o.W + ' pixels' + (o.C === 3 ? ' in three channels R, G, B' : o.C === 2 ? ' in two channels R and G' : '') + (o.inv ? ', the brightness is inverted' : '') +
          ': 0 is black, 1 is white. For the network it is just ' + (o.C > 1 ? o.C + ' tables' : 'a table') + ' of ' + o.n + ' numbers — it knows nothing of lines or objects yet.',
        conv: (o) => o.F + ' ' + o.kw + ' of size ' + o.k + '×' + o.k + (o.F === 1 ? ' moves' : ' move') + ' over the input with stride ' + o.s + (o.p ? ' and zero padding ' + o.p : ' without padding') +
          ': every cell of a map is the sum of ' + o.terms + ' products of the window and the kernel plus a bias. The size of the map: (' + o.H + ' + 2·' + o.p + ' − ' + o.k + ') / ' + o.s + ' + 1 = ' + o.Ho +
          (o.F > 1 ? '. The kernel “' + o.top + '” responded most strongly (up to ' + o.topMax + ')' : '. The largest response is ' + o.topMax) + '; where the pattern of a kernel is absent, the response is near 0.',
        conv2: (o) => 'A kernel of the second layer is not flat: it has ' + o.C + (o.C === 1 ? ' slice ' : ' slices ') + o.k + '×' + o.k + ' — one for each map of layer 1, so a cell is the sum of ' + o.terms +
          ' products over all the maps at once plus a bias. This is how simple features (edges) build complex ones — corners and combinations. Padding ' + o.p + ' keeps the size ' + o.Ho + '×' + o.Wo + '.',
        relu: (o) => 'ReLU kept the positive responses and zeroed ' + o.zero + ' of the cells: a negative response means “the pattern reversed” (for example, light to dark instead of dark to light), and the network drops it. The map now answers the question “where is the pattern”.',
        sig: () => 'σ turned every number into the interval (0, 1): 0 became 0.5, strong positive responses are near 1, strong negative ones near 0. Nothing is zeroed, but a “flat area” is now 0.5, not 0.',
        tanh: () => 'tanh squeezed the responses into the interval (−1, 1): the sign stays, and numbers large in absolute value hit ±1 — a strong and a very strong response hardly differ.',
        pool: (o) => (o.type === 'max'
          ? 'The largest number of every 2×2 window (stride ' + o.ps + ') remained: ' + o.H + '×' + o.W + ' → ' + o.Ho + '×' + o.Wo + ', ' + o.ratio + ' times fewer cells. The strong responses survived (the maximum ' + o.m1 + ' → ' + o.m2 + '), and a shift of the pattern by a pixel inside a window does not change the result — this makes the network more robust to small shifts.'
          : 'Every 2×2 window (stride ' + o.ps + ') is replaced by its mean: ' + o.H + '×' + o.W + ' → ' + o.Ho + '×' + o.Wo + ', ' + o.ratio + ' times fewer cells. The map is smoothed, sharp peaks got lower (the maximum ' + o.m1 + ' → ' + o.m2 + ').'),
        gap: (o) => 'The last step is the global mean: the network reduces every map to one number — “how much of this feature is in the image”. ' + (o.F > 1 ? 'The most is “' + o.top + '” (' + o.v + '). ' : '') +
          'These ' + o.F + ' ' + o.nw + ' would go into a fully connected layer that decides what is in the image.',
        rf: (o) => 'A cell of the last map sees an area of ' + o.rf + '×' + o.rf + ' input pixels — this is its field of view (' + o.share + ' of the image width).',
        numW: (n) => (n === 1 ? 'number' : 'numbers'),
        biasNeg: (o) => ' The kernel “' + o.name + '” has the bias ' + o.b + ': almost all of its map is below zero, and only where the response beats the threshold is it above zero; ReLU will keep exactly those places.',
      },
      chg: 'What changed',
      prop: { sample: 'Image', size: 'Input size', color: 'Channels', invert: 'Inversion', src: 'Kernels', k1: 'Kernels of layer 1', custom: 'Own kernel', s1: 'Stride', p1: 'Padding', act1: 'Activation of layer 1', pool1: 'Pooling of layer 1', l2: 'Second layer', k2: 'Kernels of layer 2', act2: 'Activation of layer 2', pool2: 'Pooling of layer 2' },
      onOff: ['off', 'on'],
      dShape: (n, a, b) => n + ': ' + a + ' → ' + b + '.', dRf: (a, b) => 'Field of view of a cell of the last map: ' + a + ' → ' + b + '.',
      dMul: (a, b) => 'Multiplications per image: ' + a + ' → ' + b + '.', dZero: (n, a, b) => n + ': zeros ' + a + ' → ' + b + '.',
      dMax: (n, a, b) => n + ': the largest number ' + a + ' → ' + b + '.', dSame: 'The shape of the maps is the same — the numbers on the maps changed.',
      insp: {
        h: 'The cell under the pointer', hint: 'Hover over a cell of any map (on a phone — tap it): here you will see how it is computed, and on the maps above a frame shows its field of view. A click pins the cell, another click unpins it.',
        cell: (r, c) => 'row ' + r + ', column ' + c, win: 'Window', ker: 'Kernel', prod: 'Products', sum: 'Sum of products', bias: 'bias b',
        padZ: 'dashed — zero padding', poolWin: 'Pooling window 2×2', pick: 'the largest', mean: 'mean of four', pix: 'Input pixel',
        rf: (o) => 'Field of view on the input: rows ' + o.r0 + '–' + o.r1 + ', columns ' + o.q0 + '–' + o.q1 + ' (' + o.h + '×' + o.w + ')', close: 'Close',
        chSum: 'Sum over the channels', perCh: (c) => 'slice ' + c,
      },
      anim: { play: 'How the kernel slides', pause: 'Pause', step: 'Next window', stop: 'Stop', speed: 'Speed', pos: (n, N, r, c) => 'Window ' + n + ' of ' + N + ': row ' + r + ', column ' + c },
      sum: { h: 'Layers of the network', layer: 'Layer', out: 'Output', params: 'Parameters', rf: 'Field of view', mults: 'Multiplications', total: 'Total' },
      gapH: 'How much of each feature is in the image (mean of the map)', where: 'Click a row — I will show where this feature is strongest.',
      tp: {
        head: (H, W) => 'The whole network of the problem: the image reduced to ' + H + '×' + W,
        note: (o) => 'This is how the network of the problem sees your image: ' + o.n + ' pixels, the brightness moved into the range of the problem’s inputs from ' + o.lo + ' to ' + o.hi + '. The kernels, biases and output layer are from the problem; the network was not trained on images, so ŷ is not the answer “what is in the picture” but the way the numbers pass through all the layers.',
        x: 'Input X', z: 'Convolution Z', a: 'Activation A', p: 'Pooling P', h: 'Vector h', yh: 'Output ŷ',
      },
      link: 'CNN test: the kernels of this problem on your image', small: 'The map turned out smaller than the window: reduce the stride, add padding, remove pooling or enlarge the input.',
    },
    uz: {
      img: 'Tasvir', samples: 'Namunalar', upload: 'Fayl yuklash', draw: 'Chizish', clear: 'Tozalash',
      brush: 'Mo‘yqalam', thin: 'ingichka', thick: 'qalin',
      dropHint: 'Tasvirni shu yerga sudrab keling yoki buferdan qo‘ying (Ctrl+V).',
      priv: 'Tasvir faqat brauzeringizda qayta ishlanadi va hech qayerga yuborilmaydi.',
      badFile: 'Faylni tasvir sifatida o‘qib bo‘lmadi.', drawHint: 'Sichqoncha yoki barmoq bilan chizing — tarmoq darhol qayta hisoblanadi.',
      size: 'Kirish o‘lchami', color: 'Kanallar', gray: 'kulrang, 1 kanal', rgb: 'rangli, 3 kanal', invert: 'Yorqinlikni teskari qilish',
      orig: 'Asl tasvir', fileN: (n) => 'Fayl: ' + n, drawn: 'Chizma',
      S: { house: 'Uycha', digit: '7 raqami', letter: 'A harfi', stripes: 'Chiziqlar', ring: 'Halqa', shapes: 'Shakllar', checker: 'Shaxmat taxtasi', smile: 'Tabassum' },
      net: 'Tarmoq', src: 'Yadrolar', classic: 'klassik filtrlar', task: 'masaladan',
      taskOff: 'Yuqorida masalani oching va uning kartochkasida «CNN testi» ni bosing — bu yerda uning yadrolari paydo bo‘ladi.',
      taskInfo: (o) => o.shape + ' yadrolar va siljishlar «' + o.title + '» masalasi shartidan: qadam ' + o.s + ', to‘ldirish ' + o.p + ', aktivatsiya — ' + o.act + ', puling — ' + o.pool + '. ' +
        (o.C === 2 ? 'Kirishning ikki kanali — tasvirning qizil va yashil kanallari' : 'Kirish — tasvir yorqinligi') + ', masala kirishlari oralig‘iga — ' + o.lo + ' dan ' + o.hi + ' gacha o‘tkazilgan.',
      l1: '1-qatlam', l2: '2-qatlam', on2: 'Ikkinchi svyortka qatlami', kernels: 'Yadrolar', custom: 'O‘z yadrongiz', maxK: 'ko‘pi bilan 6 ta yadro',
      stride: 'Qadam', pad: 'To‘ldirish', act: 'Aktivatsiya', pool: 'Puling', none: 'yo‘q', max: 'max 2×2', avg: 'o‘rtacha 2×2',
      ACT: { id: 'yo‘q', relu: 'ReLU', sig: 'σ', tanh: 'tanh' },
      pal: 'Xarita rangi', palSign: 'ishora', palGray: 'yorqinlik', scale: 'Shkala', scMap: 'har xaritaning o‘zi', scLayer: 'qatlamga umumiy',
      legSign: 'ko‘k — son > 0, to‘q sariq — < 0, fon — 0', legGray: 'ochroq — kattaroq',
      K: {
        vedge: ['Vertikal chegaralar', 'Ko‘ndalang Sobel: chapda −1, −2, −1, o‘ngda +1, +2, +1. O‘ng tomon chapdan yorug‘roq bo‘lsa javob > 0, qorong‘iroq bo‘lsa < 0, tekis joyda 0.'],
        hedge: ['Gorizontal chegaralar', 'Bo‘ylama Sobel: tepada −1, −2, −1, pastda +1, +2, +1. Past tepadan yorug‘roq bo‘lsa javob > 0.'],
        diag: ['Diagonal ↗', 'Oynaning o‘ng yuqori burchagida plyus, chap pastkisida minus: o‘ng yuqoriga qarab yorug‘lashsa javob > 0 — yadro qiya chegaralarni shunday topadi.'],
        adiag: ['Diagonal ↖', 'Oynaning chap yuqori burchagida plyus, o‘ng pastkisida minus: chap yuqoriga qarab yorug‘lashsa javob > 0 — boshqa yo‘nalishdagi qiya chegaralar.'],
        outline: ['Kontur', 'Markaz × 8 minus sakkiz qo‘shni: tekis joyda 0, chiziq, nuqta va chegarada kuchli javob. Shakl chegarasini topadi.'],
        blur: ['Xiralashtirish', 'Oynadagi to‘qqiz pikselning o‘rtachasi: mayda detallar va shovqinni tekislaydi, hech qanday naqsh izlamaydi.'],
        sharpen: ['Keskinlik', 'Markaz × 5 minus to‘rt qo‘shni: yorqinlik farqlarini kuchaytiradi, tekis joylarni o‘zgartirmaydi.'],
        emboss: ['Bo‘rttirish', 'O‘ng pastda plyus, chap yuqorida minus: tasvir bo‘rtib chiqqandek, yorug‘lik burchakdan tushgandek ko‘rinadi.'],
        ident: ['Ayniy', 'Markazda bir: xarita kirishni takrorlaydi. Svyortka o‘zi hech narsa izlamaydi — hammasini yadro sonlari hal qiladi.'],
        custom: ['O‘z yadrongiz', 'Sonlarni o‘zingiz berasiz: ishoralarni almashtiring yoki bir qatorga birlar qo‘ying va xarita qanday o‘zgarishini ko‘ring.'],
      },
      K2: {
        all: ['Barcha belgilar', '1-qatlamning har bir xaritasida «xiralashtirish» qatlami: katak — yaqindagi barcha belgilar yig‘indisi. Har qanday chegara ko‘p joy — yorqin.'],
        corner: ['Ikkala chegara yonma-yon', 'Xiralashtirilgan vertikal va gorizontal chegaralar qo‘shiladi, b = −1 siljish esa bo‘sag‘ani ayiradi: ReLU dan keyin ikkala yo‘nalishdagi chegaralar yonma-yon joylar qoladi — burchaklar va qiya chiziqlar (qiya chegara biroz vertikal ham, biroz gorizontal ham). Neyron ikki belgidan «VA» ni shunday yasaydi.'],
        vh: ['Vertikal − gorizontal', 'Vertikal chegaralar xaritasida markazda +1, gorizontallar xaritasida −1 bo‘lgan qatlam: ko‘k — vertikal chegara, to‘q sariq — gorizontal.'],
      },
      needVH: '1-qatlamda «Vertikal chegaralar» va «Gorizontal chegaralar» yadrolari kerak',
      filt: (f) => f + '-filtr', chan: (c) => c + '-kanal', chN: { gray: ['yorqinlik'], rgb: ['R', 'G', 'B'], rg: ['R', 'G'] }, colorT: 'rang',
      stage: { input: 'Kirish', conv: (l) => 'Svyortka, ' + l + '-qatlam', act: (f) => 'Aktivatsiya ' + f, pool: (t) => (t === 'max' ? 'Max-puling' : 'O‘rtacha puling'), gap: 'Tarmoq nimani ko‘rdi' },
      op: { conv: (k, s, p) => 'svyortka ' + k + '×' + k + ', qadam ' + s + (p ? ', to‘ldirish ' + p : ''), pool: (t) => (t === 'max' ? 'max 2×2' : 'o‘rtacha 2×2'), gap: 'xarita o‘rtachasi' },
      badge: { shape: 'shakl', params: 'parametr', rf: 'ko‘rish maydoni', mults: 'ko‘paytirish' },
      looks: 'Yadrolar nimani izlaydi', range: (a, b) => a + ' dan ' + b + ' gacha',
      kerWord: () => 'ta yadro',
      ex: {
        input: (o) => 'Tasvir ' + o.H + '×' + o.W + ' pikselgacha kichraytirildi' + (o.C === 3 ? ', uch kanalda — R, G, B' : o.C === 2 ? ', ikki kanalda — R va G' : '') + (o.inv ? ', yorqinlik teskari qilindi' : '') +
          ': 0 — qora, 1 — oq. Tarmoq uchun bu shunchaki ' + o.n + ' ta sondan iborat ' + (o.C > 1 ? o.C + ' ta jadval' : 'jadval') + ' — u hali chiziq ham, buyum ham bilmaydi.',
        conv: (o) => o.F + ' ' + o.kw + ' ' + o.k + '×' + o.k + ' kirish bo‘ylab ' + o.s + ' qadam bilan' + (o.p ? ' va ' + o.p + ' nol to‘ldirish bilan' : ', to‘ldirishsiz') +
          ' yuradi: xaritaning har bir katagi — oyna va yadro ' + o.terms + ' ta ko‘paytmasining yig‘indisi plyus siljish. Xarita o‘lchami: (' + o.H + ' + 2·' + o.p + ' − ' + o.k + ') / ' + o.s + ' + 1 = ' + o.Ho +
          (o.F > 1 ? '. Eng kuchli javobni «' + o.top + '» yadrosi berdi (' + o.topMax + ' gacha)' : '. Eng katta javob — ' + o.topMax) + '; yadro naqshi yo‘q joyda javob 0 ga yaqin.',
        conv2: (o) => 'Ikkinchi qatlam yadrosi yassi emas: unda ' + o.C + ' ta ' + o.k + '×' + o.k + ' qatlam bor — 1-qatlamning har bir xaritasiga bittadan, shuning uchun katak — barcha xaritalar bo‘yicha birdaniga ' + o.terms +
          ' ta ko‘paytma yig‘indisi plyus siljish. Oddiy belgilardan (chegaralar) murakkablari — burchaklar va birikmalar shunday yig‘iladi. ' + o.p + ' to‘ldirish ' + o.Ho + '×' + o.Wo + ' o‘lchamni saqlaydi.',
        relu: (o) => 'ReLU musbat javoblarni qoldirdi va kataklarning ' + o.zero + ' qismini nolga aylantirdi: manfiy javob «teskari naqsh» degani (masalan, qorong‘idan yorug‘ga emas, yorug‘dan qorong‘iga o‘tish), tarmoq uni tashlab yuboradi. Xarita endi «naqsh qayerda bor» savoliga javob.',
        sig: () => 'σ har bir sonni (0; 1) oraliqqa o‘tkazdi: 0 soni 0,5 ga aylandi, kuchli musbat javoblar 1 ga, kuchli manfiylari 0 ga yaqin. Hech narsa nolga aylanmadi, lekin «tekis joy» endi 0 emas, 0,5.',
        tanh: () => 'tanh javoblarni (−1; 1) oraliqqa siqdi: ishora qoldi, moduli katta sonlar esa ±1 ga taqaldi — kuchli va juda kuchli javob deyarli farq qilmaydi.',
        pool: (o) => (o.type === 'max'
          ? 'Har bir 2×2 oynadan (qadam ' + o.ps + ') eng katta son qoldi: ' + o.H + '×' + o.W + ' → ' + o.Ho + '×' + o.Wo + ', kataklar ' + o.ratio + ' marta kam. Kuchli javoblar saqlandi (maksimum ' + o.m1 + ' → ' + o.m2 + '), oyna ichida naqshning bir pikselga siljishi esa natijani o‘zgartirmaydi — tarmoq mayda siljishlarga chidamliroq bo‘ladi.'
          : 'Har bir 2×2 oyna (qadam ' + o.ps + ') o‘rtachasi bilan almashtirildi: ' + o.H + '×' + o.W + ' → ' + o.Ho + '×' + o.Wo + ', kataklar ' + o.ratio + ' marta kam. Xarita tekislandi, o‘tkir cho‘qqilar pasaydi (maksimum ' + o.m1 + ' → ' + o.m2 + ').'),
        gap: (o) => 'Oxirgi qadam — global o‘rtacha: tarmoq har bir xaritani bitta songa keltiradi — «bu belgi tasvirda qancha». ' + (o.F > 1 ? 'Eng ko‘pi — «' + o.top + '» (' + o.v + '). ' : '') +
          'Mana shu ' + o.F + ' ' + o.nw + ' tasvirda nima borligini hal qiladigan to‘liq bog‘langan qatlamga borardi.',
        rf: (o) => 'Oxirgi xarita katagi kirishning ' + o.rf + '×' + o.rf + ' pikselli qismini ko‘radi — bu uning ko‘rish maydoni (tasvir kengligining ' + o.share + ' qismi).',
        numW: () => 'ta son',
        biasNeg: (o) => ' «' + o.name + '» yadrosida siljish ' + o.b + ': uning xaritasi deyarli butunlay noldan past, faqat javob bo‘sag‘adan kuchli joylarda noldan yuqori; ReLU aynan shu joylarni qoldiradi.',
      },
      chg: 'Nima o‘zgardi',
      prop: { sample: 'Tasvir', size: 'Kirish o‘lchami', color: 'Kanallar', invert: 'Teskari qilish', src: 'Yadrolar', k1: '1-qatlam yadrolari', custom: 'O‘z yadrongiz', s1: 'Qadam', p1: 'To‘ldirish', act1: '1-qatlam aktivatsiyasi', pool1: '1-qatlam pulingi', l2: 'Ikkinchi qatlam', k2: '2-qatlam yadrolari', act2: '2-qatlam aktivatsiyasi', pool2: '2-qatlam pulingi' },
      onOff: ['o‘chiq', 'yoqilgan'],
      dShape: (n, a, b) => n + ': ' + a + ' → ' + b + '.', dRf: (a, b) => 'Oxirgi xarita katagining ko‘rish maydoni: ' + a + ' → ' + b + '.',
      dMul: (a, b) => 'Bitta tasvirga ko‘paytirishlar: ' + a + ' → ' + b + '.', dZero: (n, a, b) => n + ': nollar ' + a + ' → ' + b + '.',
      dMax: (n, a, b) => n + ': eng katta son ' + a + ' → ' + b + '.', dSame: 'Xaritalar shakli o‘sha — xaritalardagi sonlar o‘zgardi.',
      insp: {
        h: 'Ko‘rsatkich ostidagi katak', hint: 'Istalgan xarita katagi ustiga olib boring (telefonda — bosing): bu yerda u qanday hisoblangani, yuqoridagi xaritalarda esa ramka bilan uning ko‘rish maydoni chiqadi. Bosish katakni qotiradi, qayta bosish — bo‘shatadi.',
        cell: (r, c) => r + '-satr, ' + c + '-ustun', win: 'Oyna', ker: 'Yadro', prod: 'Ko‘paytmalar', sum: 'Ko‘paytmalar yig‘indisi', bias: 'siljish b',
        padZ: 'punktir — nol to‘ldirish', poolWin: '2×2 puling oynasi', pick: 'eng kattasi', mean: 'to‘rttasining o‘rtachasi', pix: 'Kirish pikseli',
        rf: (o) => 'Kirishdagi ko‘rish maydoni: ' + o.r0 + '–' + o.r1 + '-satrlar, ' + o.q0 + '–' + o.q1 + '-ustunlar (' + o.h + '×' + o.w + ')', close: 'Yopish',
        chSum: 'Kanallar bo‘yicha yig‘indi', perCh: (c) => c + '-qatlam',
      },
      anim: { play: 'Yadro qanday siljiydi', pause: 'Pauza', step: 'Keyingi oyna', stop: 'To‘xtatish', speed: 'Tezlik', pos: (n, N, r, c) => N + ' ta oynadan ' + n + '-oyna: ' + r + '-satr, ' + c + '-ustun' },
      sum: { h: 'Tarmoq qatlamlari', layer: 'Qatlam', out: 'Chiqish', params: 'Parametrlar', rf: 'Ko‘rish maydoni', mults: 'Ko‘paytirish', total: 'Jami' },
      gapH: 'Har bir belgi tasvirda qancha (xarita o‘rtachasi)', where: 'Qatorni bosing — bu belgi eng kuchli joyni ko‘rsataman.',
      tp: {
        head: (H, W) => 'Masala tarmog‘i to‘liq: ' + H + '×' + W + ' gacha kichraytirilgan tasvir',
        note: (o) => 'Masala tarmog‘i tasviringizni shunday ko‘radi: ' + o.n + ' ta piksel, yorqinlik masala kirishlari oralig‘iga — ' + o.lo + ' dan ' + o.hi + ' gacha o‘tkazilgan. Yadrolar, siljishlar va chiqish qatlami — shartdan; tarmoq tasvirlarda o‘qitilmagan, shuning uchun ŷ «rasmda nima bor» degan javob emas, sonlar barcha qatlamlardan qanday o‘tishi.',
        x: 'Kirish X', z: 'Svyortka Z', a: 'Aktivatsiya A', p: 'Puling P', h: 'h vektor', yh: 'Chiqish ŷ',
      },
      link: 'CNN testi: bu masala yadrolari o‘z tasviringizda', small: 'Xarita oynadan kichik chiqdi: qadamni kamaytiring, to‘ldirish qo‘shing, pulingni olib tashlang yoki kirishni kattalashtiring.',
    },
  };
  /* Тексты опытов, ленты прохода, скольжения ядра и «где отклик сильнее» — добавляются к TXT. */
  const TXT_MORE = {
    ru: {
      times: (x) => {
        const r = Math.round(x * 10) / 10;
        return 'в ' + fmt(r, 'ru', 1) + ' ' + (Number.isInteger(r) ? plural(r, 'раз', 'раза', 'раз') : 'раза');
      },
      big: 'Карты', bigN: 'обычные', bigY: 'крупные',
      strip: { h: 'Проход целиком', note: 'Первая карта каждой стадии. Щелчок — к стадии.', nums: (n) => n + ' ' + plural(n, 'число', 'числа', 'чисел') },
      exI: (n) => 'Пример — самая сильная клетка карты «' + n + '». Наведите на любую клетку любой карты, щелчок закрепляет её.',
      top: {
        h: 'Где каждое ядро откликнулось сильнее всего', hG: 'Где каждый признак сильнее всего',
        note: 'Участки входа под самыми сильными клетками карты: рамка — поле зрения клетки, вокруг — немного соседей. Щелчок — разобрать клетку.',
        none: 'положительных откликов нет',
      },
      sl: {
        inp: 'Вход', inpOf: (n) => 'Вход · ' + n, out: 'Карта', outOf: (n) => 'Карта «' + n + '»', math: 'Окно ⊙ ядро', back: 'Предыдущее окно', filter: 'Ядро', slice: 'Срез входа',
        padN: 'серая рамка — нулевой отступ', scrub: 'Положение окна', close: 'Закрыть', keys: '← → — окно за окном, пробел — пуск и пауза',
        then: (f) => 'дальше ' + f, chSum: (a) => 'Сумма по срезам: ' + a,
      },
      exp: {
        h: 'Опыты: что меняет каждое свойство', which: 'Свойство',
        intro: 'В каждом опыте меняется одно свойство первого слоя, а всё остальное — как в сети выше: то же изображение, то же ядро, тот же шаг. Так видно, за что отвечает каждое свойство. «Взять в сеть» переносит вариант в настройки.',
        tabs: { ker: 'Ядро', s: 'Шаг', p: 'Отступ', act: 'Активация', pool: 'Пулинг', size: 'Размер входа', shift: 'Сдвиг', noise: 'Шум' },
        kOf: 'Ядро опыта', shiftBy: 'Сдвиг вправо', noiseBy: 'Шум σ', px: (d) => d + ' px',
        now: 'сейчас в сети', take: 'Взять в сеть', full: 'в слое 1 уже 6 ядер', noAct: 'без активации', noPool: 'без пулинга',
        f: {
          sum: 'сумма чисел ядра', vis: 'заметных клеток', shape: 'форма', mults: 'умножений', max: 'наибольший |отклик|', edge: 'средний |отклик| с краю',
          inner: 'средний |отклик| внутри', range: 'диапазон', neg: 'отрицательных', zero: 'обнулено', sat: 'упёрлись в край', flat: 'ровное место',
          peak: 'наибольшее', mean: 'среднее', moved: 'сдвиг на 1 px меняет на', cover: 'окно накрывает ширины', changed: 'изменилось на',
          noise: 'шум на карте', pred: 'по формуле σ·√(Σw²)', sigma: 'σ шума',
        },
        visDef: 'Заметная клетка — |отклик| больше четверти наибольшего на этой карте.',
        barsH: 'Насколько изменилась каждая стадия (клетки на тех же местах)',
        inputN: 'Вход с шумом', diffOf: (n) => 'Разница: ' + n, mapOf: (n) => '«' + n + '»', withNoise: 'с шумом', clean: 'без шума',
        ker: (o) => 'Один и тот же вход — ' + o.n + ' разных карт: ядро — это вопрос, который сеть задаёт каждому окну. Главное различие — сумма чисел ядра. У краёв, диагоналей и контура она 0: на ровном месте отклик 0, и карта светится только там, где есть узор ядра (' + (o.many ? 'заметных клеток ' + o.det + ' — узора на этом изображении много' : 'заметных клеток всего ' + o.det) + '). У размытия, резкости, тиснения и тождественного ядра сумма 1: ровное место проходит как есть, карта повторяет яркость, и заметных клеток ' + o.keep + '.',
        s: (o) => 'Карта с шагом 2 — это карта с шагом 1, у которой оставили каждую вторую строку и каждый второй столбец: клетки совпали до последнего знака — ' + o.match + ' из ' + o.n + '. Карта ' + o.a + ' → ' + o.b + ', умножений ' + o.r + ' меньше (' + o.m1 + ' → ' + o.m2 + '). Цена — пропущенные окна: наибольший отклик ' + o.x1 + ' → ' + o.x2 + (o.lost ? ' — тонкая деталь попала между окнами.' : ', главные отклики уцелели.'),
        p: (o) => 'Отступ 1 обкладывает вход рамкой из нулей, и карта становится больше: ' + o.a + ' вместо ' + o.b + (o.keep ? ' — ровно как вход' : '') + '. Но для ядра ноль за краем — это перепад: яркость у края изображения в среднем ' + o.e + ', а за краем 0. Средний |отклик| в крайних клетках: с отступом ' + o.x1 + ', без отступа ' + o.x0 +
          (o.v === 'frame' ? ' — по краю карты появилась рамка, которой на изображении нет.' : o.v === 'dark' ? ' — по краю карта потемнела: ядро усреднило яркость с нулями за краем.' : o.v === 'black' ? ' — край изображения тёмный, ноль за ним почти не отличается, поэтому ложной рамки почти нет.' : ' — разница небольшая.'),
        act: (o) => 'Активация — одна и та же функция для каждой клетки, на соседей она не смотрит. Без неё отрицательные отклики (' + o.neg + ' клеток) остаются, и следующий слой сложит их с положительными. ReLU обнулил их все — осталось только «узор есть». σ сделала ровное место 0,5 вместо 0 и сжала отклики в (0; 1)' + (o.s0 ? ', но до краёв здесь не дошла (' + o.rS + ')' : ': ' + o.satS + ' клеток упёрлись в край') + '. tanh сохранила знак' + (o.t0 ? ' и почти не сжала отклики (' + o.rT + ').' : ', но ' + o.satT + ' клеток упёрлись в ±1 — там сильный и очень сильный отклик уже не различить.'),
        pool: (o) => 'Пулинг 2×2 уменьшает карту: ' + o.a + ' → ' + o.b + '. Max берёт сильнейшую клетку окна — пик сохранился (' + o.m0 + ' → ' + o.mMax + '), а среднее по карте выросло (' + o.a0 + ' → ' + o.aMax + '). Средний пулинг делит клетку с соседями: среднее по карте не меняется, ' + (o.low ? 'а пик ниже (' + o.mAvg + ').' : 'и пик здесь тот же (' + o.mAvg + '): сильный отклик занимает всё окно 2×2.') + ' Сдвиньте изображение на 1 пиксель вправо: карта без пулинга изменится на ' + o.c0 + ', после max — на ' + o.cMax + ', после среднего — на ' + o.cAvg + (o.ok ? ': пулинг делает сеть менее чувствительной к точному положению узора.' : '.'),
        size: (o) => 'Ядро всегда ' + o.k + '×' + o.k + ', а вход разный. На ' + o.n0 + '×' + o.n0 + ' окно накрывает ' + o.c0 + ' ширины изображения и замечает крупные перепады, на ' + o.n1 + '×' + o.n1 + ' — только ' + o.c1 + ': мелкие детали и шум. Умножений ' + o.m0 + ' → ' + o.m1 + ' — ' + o.r + ' больше. Чтобы клетка видела целый предмет, нужны несколько слоёв и пулинг: поле зрения растёт с глубиной (у сети выше — ' + o.rf + '×' + o.rf + ' пикселей).',
        shift: (o) => 'Изображение сдвинуто на ' + o.d + ' px вправо, и само оно изменилось на ' + o.c0 + ' (пиксели на тех же местах). ' +
          (o.eq === 'yes' ? 'Свёртка эквивариантна: карта не изменилась, а сдвинулась вместе с изображением: все ' + o.n + ' ' + plural(o.nN, 'клетка', 'клетки', 'клеток') + ' вдали от края совпали со сдвинутыми. ' : o.eq === 'stride' ? 'Сдвиг на ' + o.d + ' px не кратен шагу ' + o.s + ': окна легли по-другому, и карта не просто сдвинулась. ' : '') +
          'Но если сравнивать клетки на тех же местах, карта первой свёртки изменилась на ' + o.c1 + '. ' + (o.pools.length ? 'После пулинга — ' + o.pools.join(', после второго — ') + '. ' : 'Пулинга нет, и изменение не уменьшается. ') +
          (o.g0 ? '«Что увидела сеть» почти не изменилось (меньше 0,5 %): «сколько признака» почти не зависит от положения узора.' : '«Что увидела сеть» изменилось на ' + o.cg + (o.inv ? ' — ' + o.r + ' меньше, чем карта первой свёртки: «сколько признака» зависит от положения узора гораздо слабее, чем сама карта.' : '.')),
        noise: (o) => 'К каждому пикселю добавлен шум σ = ' + o.s0 + (o.sc ? ' от диапазона яркости (во входных числах сети σ = ' + o.s + ')' : '') + '. Свёртка складывает ' + o.t + ' ' + plural(o.t, 'пиксель', 'пикселя', 'пикселей') + ' с весами ядра, и шум на карте ≈ σ·√(сумма квадратов весов). У ядра «' + o.name + '» √' + o.q + ' ≈ ' + o.g + ', поэтому шум ' + (o.up ? 'усилился' : 'ослаб') + ': на карте ' + o.meas + ' (по формуле ' + o.pred + '). ' +
          (o.blur ? '' : 'У «Размытия» √(1/9) = 1/3 — шум ослаб втрое: ' + o.mb + ' (по формуле ' + o.pb + '). ') + 'Поэтому перед поиском краёв изображение часто сглаживают.',
      },
    },
    en: {
      times: (x) => fmt(Math.round(x * 10) / 10, 'en', 1) + ' times',
      big: 'Maps', bigN: 'normal', bigY: 'large',
      strip: { h: 'The whole pass', note: 'The first map of every stage. Click to go to the stage.', nums: (n) => n + (n === 1 ? ' number' : ' numbers') },
      exI: (n) => 'Example: the strongest cell of the “' + n + '” map. Hover over any cell of any map; a click pins it.',
      top: {
        h: 'Where each kernel responded most strongly', hG: 'Where each feature is strongest',
        note: 'Input patches under the strongest cells of the map: the frame is the cell’s receptive field, with a few neighbours around it. Click to break the cell down.',
        none: 'no positive responses',
      },
      sl: {
        inp: 'Input', inpOf: (n) => 'Input · ' + n, out: 'Map', outOf: (n) => '“' + n + '” map', math: 'Window ⊙ kernel', back: 'Previous window', filter: 'Kernel', slice: 'Input slice',
        padN: 'grey frame: zero padding', scrub: 'Window position', close: 'Close', keys: '← → step window by window, Space plays and pauses',
        then: (f) => 'then ' + f, chSum: (a) => 'Sum over slices: ' + a,
      },
      exp: {
        h: 'Experiments: what each property changes', which: 'Property',
        intro: 'Each experiment changes one property of the first layer, and everything else stays as in the network above: the same image, the same kernel, the same stride. This shows what each property is responsible for. “Use in network” copies a variant into the settings.',
        tabs: { ker: 'Kernel', s: 'Stride', p: 'Padding', act: 'Activation', pool: 'Pooling', size: 'Input size', shift: 'Shift', noise: 'Noise' },
        kOf: 'Kernel', shiftBy: 'Shift right', noiseBy: 'Noise σ', px: (d) => d + ' px',
        now: 'in the network now', take: 'Use in network', full: 'layer 1 already has 6 kernels', noAct: 'no activation', noPool: 'no pooling',
        f: {
          sum: 'sum of kernel entries', vis: 'visible cells', shape: 'shape', mults: 'multiplications', max: 'largest |response|', edge: 'mean |response| at the border',
          inner: 'mean |response| inside', range: 'range', neg: 'negative', zero: 'zeroed', sat: 'saturated', flat: 'flat area',
          peak: 'largest', mean: 'mean', moved: 'a 1 px shift changes it by', cover: 'window covers of the width', changed: 'changed by',
          noise: 'noise on the map', pred: 'by the formula σ·√(Σw²)', sigma: 'noise σ',
        },
        visDef: 'A visible cell has |response| above a quarter of the largest on its map.',
        barsH: 'How much each stage changed (cells at the same positions)',
        inputN: 'Input with noise', diffOf: (n) => 'Difference: ' + n, mapOf: (n) => '“' + n + '”', withNoise: 'with noise', clean: 'no noise',
        ker: (o) => 'The same input gives ' + o.n + ' different maps: a kernel is a question the network asks every window. The key difference is the sum of the kernel entries. For edges, diagonals and outline it is 0: a flat area gives 0, and the map lights up only where the kernel’s pattern is (' + (o.many ? o.det + ' of the cells are visible: this image has a lot of that pattern' : 'only ' + o.det + ' of the cells are visible') + '). For blur, sharpen, emboss and identity the sum is 1: a flat area passes through unchanged, the map repeats the brightness, and ' + o.keep + ' of the cells are visible.',
        s: (o) => 'The stride-2 map is the stride-1 map with every second row and every second column kept: ' + o.match + ' of ' + o.n + ' cells match to the last digit. The map goes ' + o.a + ' → ' + o.b + ', with ' + o.r + ' fewer multiplications (' + o.m1 + ' → ' + o.m2 + '). The price is the skipped windows: the largest response goes ' + o.x1 + ' → ' + o.x2 + (o.lost ? ', so a thin detail fell between windows.' : ', so the main responses survived.'),
        p: (o) => 'Padding 1 surrounds the input with a frame of zeros, and the map grows: ' + o.a + ' instead of ' + o.b + (o.keep ? ', exactly the input size' : '') + '. But to the kernel a zero beyond the border is a jump: brightness at the image border averages ' + o.e + ', and beyond it is 0. Mean |response| in the border cells: ' + o.x1 + ' with padding, ' + o.x0 + ' without' +
          (o.v === 'frame' ? '. A frame appeared along the map border that is not in the image.' : o.v === 'dark' ? '. The map darkened along the border: the kernel averaged brightness with the zeros beyond it.' : o.v === 'black' ? '. The image border is dark, the zero beyond it hardly differs, so there is almost no false frame.' : '. The difference is small.'),
        act: (o) => 'An activation is the same function applied to every cell; it does not look at the neighbours. Without it the negative responses (' + o.neg + ' of the cells) remain, and the next layer adds them to the positive ones. ReLU zeroed all of them: only “the pattern is here” is left. σ turned a flat area into 0.5 instead of 0 and squeezed the responses into (0, 1)' + (o.s0 ? ', though here they did not reach the edges (' + o.rS + ')' : ': ' + o.satS + ' of the cells hit the edge') + '. tanh kept the sign' + (o.t0 ? ' and barely squeezed the responses (' + o.rT + ').' : ', but ' + o.satT + ' of the cells hit ±1, where a strong and a very strong response can no longer be told apart.'),
        pool: (o) => '2×2 pooling shrinks the map: ' + o.a + ' → ' + o.b + '. Max keeps the strongest cell of the window, so the peak survives (' + o.m0 + ' → ' + o.mMax + ') and the map mean grows (' + o.a0 + ' → ' + o.aMax + '). Average pooling shares a cell with its neighbours: the map mean stays the same, ' + (o.low ? 'and the peak drops (' + o.mAvg + ').' : 'and here the peak is the same too (' + o.mAvg + '): the strong response fills the whole 2×2 window.') + ' Shift the image 1 pixel to the right: the map without pooling changes by ' + o.c0 + ', after max by ' + o.cMax + ', after average by ' + o.cAvg + (o.ok ? '. Pooling makes the network less sensitive to the exact position of a pattern.' : '.'),
        size: (o) => 'The kernel is always ' + o.k + '×' + o.k + ', but the input differs. At ' + o.n0 + '×' + o.n0 + ' the window covers ' + o.c0 + ' of the image width and notices large changes; at ' + o.n1 + '×' + o.n1 + ' only ' + o.c1 + ': small details and noise. Multiplications go ' + o.m0 + ' → ' + o.m1 + ', ' + o.r + ' more. For a cell to see a whole object, the network needs several layers and pooling: the receptive field grows with depth (' + o.rf + '×' + o.rf + ' pixels in the network above).',
        shift: (o) => 'The image is shifted ' + o.d + ' px to the right, and the image itself changed by ' + o.c0 + ' (pixels at the same positions). ' +
          (o.eq === 'yes' ? 'Convolution is equivariant: the map did not change, it moved together with the image; all ' + o.n + ' cells away from the border match the shifted ones. ' : o.eq === 'stride' ? 'A ' + o.d + ' px shift is not a multiple of stride ' + o.s + ': the windows fall differently, and the map does not simply move. ' : '') +
          'But compared cell by cell at the same positions, the first convolution map changed by ' + o.c1 + '. ' + (o.pools.length ? 'After pooling: ' + o.pools.join(', after the second: ') + '. ' : 'There is no pooling, so the change does not shrink. ') +
          (o.g0 ? '“What the network saw” hardly changed (less than 0.5%): “how much of a feature” barely depends on the pattern’s position.' : '“What the network saw” changed by ' + o.cg + (o.inv ? ', ' + o.r + ' less than the first convolution map: “how much of a feature” depends on the pattern’s position much less than the map itself.' : '.')),
        noise: (o) => 'Noise with σ = ' + o.s0 + (o.sc ? ' of the brightness range (σ = ' + o.s + ' in the network’s input numbers)' : '') + ' is added to every pixel. Convolution adds up ' + o.t + ' pixels with the kernel weights, so the noise on the map ≈ σ·√(sum of squared weights). For “' + o.name + '” √' + o.q + ' ≈ ' + o.g + ', so the noise ' + (o.up ? 'grew' : 'shrank') + ': ' + o.meas + ' on the map (' + o.pred + ' by the formula). ' +
          (o.blur ? '' : 'For “Blur” √(1/9) = 1/3, so the noise shrank threefold: ' + o.mb + ' (' + o.pb + ' by the formula). ') + 'That is why images are often smoothed before looking for edges.',
      },
    },
    uz: {
      times: (x) => fmt(Math.round(x * 10) / 10, 'uz', 1) + ' marta',
      big: 'Xaritalar', bigN: 'oddiy', bigY: 'yirik',
      strip: { h: 'Butun o‘tish', note: 'Har bosqichning birinchi xaritasi. Bosing — bosqichga o‘tasiz.', nums: (n) => n + ' ta son' },
      exI: (n) => 'Misol — «' + n + '» xaritasining eng kuchli katagi. Istalgan xaritaning istalgan katagi ustiga olib boring, bosish uni qotiradi.',
      top: {
        h: 'Har bir yadro qayerda eng kuchli javob berdi', hG: 'Har bir belgi qayerda eng kuchli',
        note: 'Xaritaning eng kuchli kataklari ostidagi kirish qismlari: ramka — katakning ko‘rish maydoni, atrofida — bir oz qo‘shnilar. Bosing — katakni tahlil qilish.',
        none: 'musbat javoblar yo‘q',
      },
      sl: {
        inp: 'Kirish', inpOf: (n) => 'Kirish · ' + n, out: 'Xarita', outOf: (n) => '«' + n + '» xaritasi', math: 'Oyna ⊙ yadro', back: 'Oldingi oyna', filter: 'Yadro', slice: 'Kirish qatlami',
        padN: 'kulrang ramka — nol to‘ldirish', scrub: 'Oyna o‘rni', close: 'Yopish', keys: '← → — oynama-oyna, probel — ishga tushirish va pauza',
        then: (f) => 'keyin ' + f, chSum: (a) => 'Qatlamlar bo‘yicha yig‘indi: ' + a,
      },
      exp: {
        h: 'Tajribalar: har bir xususiyat nimani o‘zgartiradi', which: 'Xususiyat',
        intro: 'Har bir tajribada birinchi qatlamning bitta xususiyati o‘zgaradi, qolgani esa yuqoridagi tarmoqdagidek: o‘sha tasvir, o‘sha yadro, o‘sha qadam. Shunda har bir xususiyat nimaga javob berishi ko‘rinadi. «Tarmoqqa olish» variantni sozlamalarga o‘tkazadi.',
        tabs: { ker: 'Yadro', s: 'Qadam', p: 'To‘ldirish', act: 'Aktivatsiya', pool: 'Puling', size: 'Kirish o‘lchami', shift: 'Surish', noise: 'Shovqin' },
        kOf: 'Tajriba yadrosi', shiftBy: 'O‘ngga surish', noiseBy: 'Shovqin σ', px: (d) => d + ' px',
        now: 'hozir tarmoqda', take: 'Tarmoqqa olish', full: '1-qatlamda allaqachon 6 ta yadro bor', noAct: 'aktivatsiyasiz', noPool: 'pulingsiz',
        f: {
          sum: 'yadro sonlari yig‘indisi', vis: 'sezilarli kataklar', shape: 'shakl', mults: 'ko‘paytirish', max: 'eng katta |javob|', edge: 'chetdagi o‘rtacha |javob|',
          inner: 'ichkaridagi o‘rtacha |javob|', range: 'oraliq', neg: 'manfiylar', zero: 'nolga aylandi', sat: 'chegaraga taqaldi', flat: 'tekis joy',
          peak: 'eng kattasi', mean: 'o‘rtacha', moved: '1 px surish o‘zgartiradi', cover: 'oyna kenglikning qancha qismini qoplaydi', changed: 'o‘zgardi',
          noise: 'xaritadagi shovqin', pred: 'σ·√(Σw²) formula bo‘yicha', sigma: 'shovqin σ',
        },
        visDef: 'Sezilarli katak — |javob| shu xaritadagi eng kattasining choragidan katta.',
        barsH: 'Har bir bosqich qanchalik o‘zgardi (o‘sha joylardagi kataklar)',
        inputN: 'Shovqinli kirish', diffOf: (n) => 'Farq: ' + n, mapOf: (n) => '«' + n + '»', withNoise: 'shovqin bilan', clean: 'shovqinsiz',
        ker: (o) => 'Bitta kirish — ' + o.n + ' ta turli xarita: yadro — tarmoq har bir oynaga beradigan savol. Asosiy farq — yadro sonlarining yig‘indisi. Chegaralar, diagonallar va konturda u 0: tekis joyda javob 0 va xarita faqat yadro naqshi bor joyda yonadi (' + (o.many ? 'sezilarli kataklar ' + o.det + ' — bu tasvirda naqsh ko‘p' : 'sezilarli kataklar atigi ' + o.det) + '). Xiralashtirish, keskinlik, bo‘rttirish va ayniy yadroda yig‘indi 1: tekis joy o‘zgarmay o‘tadi, xarita yorqinlikni takrorlaydi va sezilarli kataklar ' + o.keep + '.',
        s: (o) => '2 qadamli xarita — har ikkinchi satri va har ikkinchi ustuni qoldirilgan 1 qadamli xaritaning o‘zi: ' + o.n + ' ta katakdan ' + o.match + ' tasi oxirgi raqamigacha mos keldi. Xarita ' + o.a + ' → ' + o.b + ', ko‘paytirishlar ' + o.r + ' kam (' + o.m1 + ' → ' + o.m2 + '). Bahosi — o‘tkazib yuborilgan oynalar: eng katta javob ' + o.x1 + ' → ' + o.x2 + (o.lost ? ' — ingichka detal oynalar orasiga tushib qoldi.' : ', asosiy javoblar saqlandi.'),
        p: (o) => '1 to‘ldirish kirishni nollar ramkasi bilan o‘raydi va xarita kattalashadi: ' + o.b + ' o‘rniga ' + o.a + (o.keep ? ' — xuddi kirishdek' : '') + '. Lekin yadro uchun chetdan tashqaridagi nol — bu sakrash: tasvir chetidagi yorqinlik o‘rtacha ' + o.e + ', tashqarida esa 0. Chetki kataklardagi o‘rtacha |javob|: to‘ldirish bilan ' + o.x1 + ', to‘ldirishsiz ' + o.x0 +
          (o.v === 'frame' ? ' — xarita chetida tasvirda yo‘q ramka paydo bo‘ldi.' : o.v === 'dark' ? ' — xarita cheti qoraydi: yadro yorqinlikni chetdan tashqaridagi nollar bilan o‘rtachaladi.' : o.v === 'black' ? ' — tasvir cheti qorong‘i, undan tashqaridagi nol deyarli farq qilmaydi, shuning uchun soxta ramka deyarli yo‘q.' : ' — farq kichik.'),
        act: (o) => 'Aktivatsiya — har bir katak uchun bir xil funksiya, u qo‘shnilarga qaramaydi. Usiz manfiy javoblar (kataklarning ' + o.neg + ' qismi) qoladi va keyingi qatlam ularni musbatlari bilan qo‘shib yuboradi. ReLU ularning hammasini nolga aylantirdi — faqat «naqsh bor» qoldi. σ tekis joyni 0 o‘rniga 0,5 qildi va javoblarni (0; 1) ga siqdi' + (o.s0 ? ', lekin bu yerda ular chegaralarga yetmadi (' + o.rS + ')' : ': kataklarning ' + o.satS + ' qismi chegaraga taqaldi') + '. tanh ishorani saqladi' + (o.t0 ? ' va javoblarni deyarli siqmadi (' + o.rT + ').' : ', lekin kataklarning ' + o.satT + ' qismi ±1 ga taqaldi — u yerda kuchli va juda kuchli javobni ajratib bo‘lmaydi.'),
        pool: (o) => '2×2 puling xaritani kichraytiradi: ' + o.a + ' → ' + o.b + '. Max oynaning eng kuchli katagini oladi — cho‘qqi saqlandi (' + o.m0 + ' → ' + o.mMax + '), xarita o‘rtachasi esa oshdi (' + o.a0 + ' → ' + o.aMax + '). O‘rtacha puling katakni qo‘shnilari bilan bo‘lishadi: xarita o‘rtachasi o‘zgarmaydi, ' + (o.low ? 'cho‘qqi esa pasayadi (' + o.mAvg + ').' : 'cho‘qqi ham bu yerda o‘sha (' + o.mAvg + '): kuchli javob butun 2×2 oynani egallagan.') + ' Tasvirni 1 piksel o‘ngga suring: pulingsiz xarita ' + o.c0 + ', max dan keyin ' + o.cMax + ', o‘rtachadan keyin ' + o.cAvg + ' o‘zgaradi' + (o.ok ? ': puling tarmoqni naqshning aniq o‘rniga kamroq sezgir qiladi.' : '.'),
        size: (o) => 'Yadro har doim ' + o.k + '×' + o.k + ', kirish esa turlicha. ' + o.n0 + '×' + o.n0 + ' da oyna tasvir kengligining ' + o.c0 + ' qismini qoplaydi va yirik farqlarni sezadi, ' + o.n1 + '×' + o.n1 + ' da — atigi ' + o.c1 + ': mayda detallar va shovqinni. Ko‘paytirishlar ' + o.m0 + ' → ' + o.m1 + ' — ' + o.r + ' ko‘p. Katak butun buyumni ko‘rishi uchun bir necha qatlam va puling kerak: ko‘rish maydoni chuqurlik bilan o‘sadi (yuqoridagi tarmoqda — ' + o.rf + '×' + o.rf + ' piksel).',
        shift: (o) => 'Tasvir ' + o.d + ' px o‘ngga surildi va uning o‘zi ' + o.c0 + ' o‘zgardi (o‘sha joylardagi piksellar). ' +
          (o.eq === 'yes' ? 'Svyortka ekvivariant: xarita o‘zgarmadi, tasvir bilan birga surildi — chetdan uzoqdagi barcha ' + o.n + ' ta katak surilganlari bilan mos keldi. ' : o.eq === 'stride' ? o.d + ' px surish ' + o.s + ' qadamga karrali emas: oynalar boshqacha tushdi va xarita shunchaki surilmadi. ' : '') +
          'Lekin o‘sha joylardagi kataklarni solishtirsak, birinchi svyortka xaritasi ' + o.c1 + ' o‘zgardi. ' + (o.pools.length ? 'Pulingdan keyin — ' + o.pools.join(', ikkinchisidan keyin — ') + '. ' : 'Puling yo‘q, shuning uchun o‘zgarish kamaymaydi. ') +
          (o.g0 ? '«Tarmoq nimani ko‘rdi» deyarli o‘zgarmadi (0,5 % dan kam): «belgi qancha» naqshning o‘rniga deyarli bog‘liq emas.' : '«Tarmoq nimani ko‘rdi» ' + o.cg + ' o‘zgardi' + (o.inv ? ' — birinchi svyortka xaritasidan ' + o.r + ' kam: «belgi qancha» naqshning o‘rniga xaritaning o‘ziga qaraganda ancha kam bog‘liq.' : '.')),
        noise: (o) => 'Har bir pikselga σ = ' + o.s0 + (o.sc ? ' yorqinlik oralig‘idan (tarmoqning kirish sonlarida σ = ' + o.s + ')' : '') + ' shovqin qo‘shildi. Svyortka ' + o.t + ' ta pikselni yadro vaznlari bilan qo‘shadi, shuning uchun xaritadagi shovqin ≈ σ·√(vaznlar kvadratlari yig‘indisi). «' + o.name + '» yadrosida √' + o.q + ' ≈ ' + o.g + ', shuning uchun shovqin ' + (o.up ? 'kuchaydi' : 'susaydi') + ': xaritada ' + o.meas + ' (formula bo‘yicha ' + o.pred + '). ' +
          (o.blur ? '' : '«Xiralashtirish» da √(1/9) = 1/3 — shovqin uch marta susaydi: ' + o.mb + ' (formula bo‘yicha ' + o.pb + '). ') + 'Shuning uchun chegaralarni izlashdan oldin tasvir ko‘pincha tekislanadi.',
      },
    },
  };
  Object.keys(TXT_MORE).forEach((l) => Object.assign(TXT[l], TXT_MORE[l]));
  const TX = (lang) => TXT[lang] || TXT.ru;
  function plural(n, one, few, many) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }

  /* ================================================================== числа */
  /** Число по правилам языка: ru и uz — запятая, en — точка; минус «−»; лишние нули справа убраны. */
  function fmt(v, lang, d) {
    if (!Number.isFinite(v)) return '—';
    const a = Math.abs(v);
    const dd = d != null ? d : a >= 100 ? 0 : a >= 10 ? 1 : 2;
    let s = (Math.round(v * 10 ** dd) / 10 ** dd).toFixed(dd);
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    s = s.replace('-', '−');
    return lang === 'en' ? s : s.replace('.', ',');
  }
  /** Целое с разделителем разрядов: 34 596 (ru, uz) или 34,596 (en). */
  const int = (n, lang) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : '\u202f');
  const pct = (v, lang) => Math.round(v * 100) + (lang === 'en' ? '%' : '\u00a0%');

  /* ================================================================== ядра */
  const B9 = [[1, 1, 1], [1, 1, 1], [1, 1, 1]].map((r) => r.map((v) => v / 9));
  const KER = {
    vedge: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]],
    hedge: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]],
    diag: [[0, 1, 2], [-1, 0, 1], [-2, -1, 0]],
    adiag: [[2, 1, 0], [1, 0, -1], [0, -1, -2]],
    outline: [[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]],
    blur: B9,
    sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
    emboss: [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]],
    ident: [[0, 0, 0], [0, 1, 0], [0, 0, 0]],
  };
  const KIDS = Object.keys(KER);
  const ZERO3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const CENTER = (v) => [[0, 0, 0], [0, v, 0], [0, 0, 0]];
  /** Порог «Оба края рядом»: сумма размытых краёв, чтобы клетка ожила, должна быть больше 1. */
  const CORNER_B = -1;
  /** Ядра второго слоя: срез на каждую карту слоя 1 по её роли (id ядра слоя 1). */
  const L2 = {
    all: { need: [], make: (roles) => ({ K: roles.map(() => B9), b: 0 }) },
    corner: { need: ['vedge', 'hedge'], make: (roles) => ({ K: roles.map((r) => (r === 'vedge' || r === 'hedge' ? B9 : ZERO3)), b: CORNER_B }) },
    vh: { need: ['vedge', 'hedge'], make: (roles) => ({ K: roles.map((r) => (r === 'vedge' ? CENTER(1) : r === 'hedge' ? CENTER(-1) : ZERO3)), b: 0 }) },
  };
  const L2IDS = Object.keys(L2);
  const l2ok = (id, roles) => L2[id].need.every((r) => roles.includes(r));

  /* ================================================================== образцы */
  const SN = 128;
  /** Растр N×N из функции цвета paint(x, y) → [r, g, b] (x, y и цвет — от 0 до 1), сглаживание 3×3 подточками. */
  function raster(paint, N) {
    const n = N || SN;
    const out = new Uint8ClampedArray(n * n * 4);
    const ss = 3;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let r = 0;
        let g = 0;
        let b = 0;
        for (let a = 0; a < ss; a++) {
          for (let c = 0; c < ss; c++) {
            const col = paint((x + (c + 0.5) / ss) / n, (y + (a + 0.5) / ss) / n);
            r += col[0];
            g += col[1];
            b += col[2];
          }
        }
        const o = (y * n + x) * 4;
        out[o] = Math.round((255 * r) / (ss * ss));
        out[o + 1] = Math.round((255 * g) / (ss * ss));
        out[o + 2] = Math.round((255 * b) / (ss * ss));
        out[o + 3] = 255;
      }
    }
    return { w: n, h: n, data: out };
  }
  const segD = (x, y, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };
  const inTri = (x, y, A, B, C) => {
    const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
    const P = [x, y];
    const d1 = s(P, A, B);
    const d2 = s(P, B, C);
    const d3 = s(P, C, A);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  const inBox = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const INK = [0.08, 0.08, 0.1];
  const PAPER = [0.97, 0.97, 0.96];
  const SAMPLES = {
    house: (x, y) => {
      if (inBox(x, y, 0.44, 0.62, 0.56, 0.86)) return [0.42, 0.26, 0.15];
      if (inBox(x, y, 0.28, 0.55, 0.38, 0.66) || inBox(x, y, 0.62, 0.55, 0.72, 0.66)) return [0.8, 0.92, 1];
      if (inBox(x, y, 0.22, 0.46, 0.78, 0.86)) return [0.72, 0.3, 0.22];
      if (inTri(x, y, [0.14, 0.47], [0.86, 0.47], [0.5, 0.15])) return [0.22, 0.2, 0.26];
      if (y > 0.86) return [0.36, 0.6, 0.3];
      return [0.88, 0.94, 1];
    },
    digit: (x, y) => (Math.min(segD(x, y, 0.27, 0.2, 0.73, 0.2), segD(x, y, 0.73, 0.2, 0.42, 0.84), segD(x, y, 0.4, 0.52, 0.64, 0.52)) < 0.065 ? INK : PAPER),
    letter: (x, y) => (Math.min(segD(x, y, 0.5, 0.15, 0.24, 0.86), segD(x, y, 0.5, 0.15, 0.76, 0.86), segD(x, y, 0.34, 0.6, 0.66, 0.6)) < 0.06 ? INK : PAPER),
    stripes: (x, y) => ((x < 0.5 ? Math.floor(x * 16) : Math.floor(y * 16)) % 2 ? INK : PAPER),
    ring: (x, y) => {
      const r = Math.hypot(x - 0.5, y - 0.5);
      return r > 0.22 && r < 0.36 ? [0.12, 0.2, 0.45] : PAPER;
    },
    shapes: (x, y) => {
      if (Math.hypot(x - 0.3, y - 0.3) < 0.17) return [0.86, 0.2, 0.18];
      if (inBox(x, y, 0.56, 0.16, 0.86, 0.46)) return [0.18, 0.62, 0.3];
      if (inTri(x, y, [0.18, 0.88], [0.52, 0.88], [0.35, 0.56])) return [0.2, 0.32, 0.85];
      if (Math.hypot(x - 0.71, y - 0.72) < 0.15 && Math.hypot(x - 0.71, y - 0.72) > 0.08) return [0.95, 0.72, 0.1];
      return [0.93, 0.93, 0.9];
    },
    checker: (x, y) => ((Math.floor(x * 8) + Math.floor(y * 8)) % 2 ? INK : PAPER),
    smile: (x, y) => {
      const r = Math.hypot(x - 0.5, y - 0.5);
      if (r > 0.4) return PAPER;
      if (r > 0.37) return [0.35, 0.25, 0.05];
      if (Math.hypot(x - 0.37, y - 0.4) < 0.05 || Math.hypot(x - 0.63, y - 0.4) < 0.05) return [0.2, 0.15, 0.05];
      const m = Math.hypot(x - 0.5, y - 0.5);
      if (y > 0.55 && m > 0.2 && m < 0.26) return [0.55, 0.12, 0.1];
      return [1, 0.82, 0.25];
    },
  };
  const SIDS = Object.keys(SAMPLES);
  const sample = (id, N) => raster(SAMPLES[id] || SAMPLES.house, N);

  /* ================================================================== тензоры */
  const tensor = (C, H, W) => ({ C, H, W, d: new Float64Array(C * H * W) });
  const at = (T, c, i, j) => T.d[(c * T.H + i) * T.W + j];
  /** Тензор из вложенного массива [c][i][j] и обратно. */
  function fromNested(x) {
    const T = tensor(x.length, x[0].length, x[0][0].length);
    x.forEach((ch, c) => ch.forEach((row, i) => row.forEach((v, j) => { T.d[(c * T.H + i) * T.W + j] = v; })));
    return T;
  }
  const toNested = (T) => Array.from({ length: T.C }, (_, c) => Array.from({ length: T.H }, (_, i) => Array.from({ length: T.W }, (_, j) => at(T, c, i, j))));
  /**
   * RGBA → тензор H×W: средняя часть изображения с отношением сторон W/H, каждый пиксель входа — среднее пикселей
   * исходного изображения, чьи центры попали в его квадрат (при увеличении — ближайший). ch: gray | rgb | rg; inv — 1 − v.
   */
  function fromImage(img, Hn, Wn, ch, inv) {
    const { w, h, data } = img;
    const asp = Wn / Hn;
    const cw = w / h > asp ? h * asp : w;
    const chh = w / h > asp ? h : w / asp;
    const ox = (w - cw) / 2;
    const oy = (h - chh) / 2;
    const sx = cw / Wn;
    const sy = chh / Hn;
    const C = ch === 'rgb' ? 3 : ch === 'rg' ? 2 : 1;
    const T = tensor(C, Hn, Wn);
    const span = (a0, a1, lim) => {
      let a = Math.ceil(a0 - 0.5);
      let b = Math.ceil(a1 - 0.5) - 1;
      if (b < a) a = b = Math.floor((a0 + a1) / 2);
      return [Math.max(0, Math.min(lim - 1, a)), Math.max(0, Math.min(lim - 1, b))];
    };
    for (let i = 0; i < Hn; i++) {
      const [ya, yb] = span(oy + i * sy, oy + (i + 1) * sy, h);
      for (let j = 0; j < Wn; j++) {
        const [xa, xb] = span(ox + j * sx, ox + (j + 1) * sx, w);
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let y = ya; y <= yb; y++) {
          for (let x = xa; x <= xb; x++) {
            const o = (y * w + x) * 4;
            r += data[o];
            g += data[o + 1];
            b += data[o + 2];
            n++;
          }
        }
        const v = [r / n / 255, g / n / 255, b / n / 255];
        const put = (c, val) => { T.d[(c * Hn + i) * Wn + j] = inv ? 1 - val : val; };
        if (C === 1) put(0, 0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]);
        else for (let c = 0; c < C; c++) put(c, v[c]);
      }
    }
    return T;
  }

  /* ================================================================== слои */
  /** Свёртка: те же клетки и тот же порядок сложения, что в движке (каналы, строки ядра, столбцы ядра; отступ — нули). */
  function conv(T, K, b, s, p) {
    const F = K.length;
    const k = K[0][0].length;
    const Ho = Math.floor((T.H + 2 * p - k) / s) + 1;
    const Wo = Math.floor((T.W + 2 * p - k) / s) + 1;
    if (Ho < 1 || Wo < 1 || K[0].length !== T.C) return null;
    const O = tensor(F, Ho, Wo);
    for (let f = 0; f < F; f++) {
      for (let i = 0; i < Ho; i++) {
        for (let j = 0; j < Wo; j++) {
          let acc = 0;
          for (let c = 0; c < T.C; c++) {
            for (let u = 0; u < k; u++) {
              const r = s * i + u - p;
              if (r < 0 || r >= T.H) continue;
              for (let v = 0; v < k; v++) {
                const q = s * j + v - p;
                if (q < 0 || q >= T.W) continue;
                acc += K[f][c][u][v] * T.d[(c * T.H + r) * T.W + q];
              }
            }
          }
          O.d[(f * Ho + i) * Wo + j] = acc + b[f];
        }
      }
    }
    return O;
  }
  const ACTF = { relu: (z) => (z > 0 ? z : 0), sig: (z) => 1 / (1 + Math.exp(-z)), tanh: Math.tanh, id: (z) => z };
  function act(T, fn) {
    const O = tensor(T.C, T.H, T.W);
    const f = ACTF[fn] || ACTF.id;
    for (let n = 0; n < T.d.length; n++) O.d[n] = f(T.d[n]);
    return O;
  }
  /** Пулинг 2×2 с шагом pst; у max — номер победителя окна (0–3, первый из равных, как в движке). */
  function pool(T, type, pst) {
    const ps = 2;
    const Ho = Math.floor((T.H - ps) / pst) + 1;
    const Wo = Math.floor((T.W - ps) / pst) + 1;
    if (Ho < 1 || Wo < 1) return null;
    const O = tensor(T.C, Ho, Wo);
    const arg = type === 'max' ? new Int8Array(T.C * Ho * Wo) : null;
    for (let c = 0; c < T.C; c++) {
      for (let i = 0; i < Ho; i++) {
        for (let j = 0; j < Wo; j++) {
          const vals = [at(T, c, pst * i, pst * j), at(T, c, pst * i, pst * j + 1), at(T, c, pst * i + 1, pst * j), at(T, c, pst * i + 1, pst * j + 1)];
          const o = (c * Ho + i) * Wo + j;
          if (type === 'max') {
            let m = 0;
            vals.forEach((v, n) => { if (v > vals[m]) m = n; });
            O.d[o] = vals[m];
            arg[o] = m;
          } else O.d[o] = (vals[0] + vals[1] + vals[2] + vals[3]) / 4;
        }
      }
    }
    return { T: O, arg };
  }
  /** Статистика каждой карты: наименьшее и наибольшее (с местом), среднее, доля нулей и положительных. */
  function stats(T) {
    const per = [];
    const n = T.H * T.W;
    for (let c = 0; c < T.C; c++) {
      let mn = Infinity;
      let mx = -Infinity;
      let s = 0;
      let z = 0;
      let pos = 0;
      let imn = 0;
      let imx = 0;
      for (let k = 0; k < n; k++) {
        const v = T.d[c * n + k];
        s += v;
        if (v < mn) { mn = v; imn = k; }
        if (v > mx) { mx = v; imx = k; }
        if (Math.abs(v) < 1e-12) z++;
        else if (v > 0) pos++;
      }
      per.push({ min: mn, max: mx, mean: s / n, zero: z / n, pos: pos / n, amax: Math.max(Math.abs(mn), Math.abs(mx)), argmax: [Math.floor(imx / T.W), imx % T.W], argmin: [Math.floor(imn / T.W), imn % T.W] });
    }
    const all = { min: Math.min(...per.map((x) => x.min)), max: Math.max(...per.map((x) => x.max)), zero: per.reduce((a, x) => a + x.zero, 0) / per.length };
    all.amax = Math.max(Math.abs(all.min), Math.abs(all.max));
    return { per, all };
  }

  /* ================================================================== сети */
  /** Классические фильтры: ядра из KER (у цветного входа — три одинаковых среза по трети), второй слой — из L2. */
  function classicSpec(pref, C, lang) {
    const X = TX(lang);
    const ids1 = (pref.k1 || []).filter((id) => KER[id] || id === 'custom').slice(0, 6);
    if (!ids1.length) ids1.push('vedge');
    const ker = (id) => (id === 'custom' ? pref.custom : KER[id]);
    const layers = [{
      K: ids1.map((id) => Array.from({ length: C }, () => ker(id).map((r) => r.map((v) => v / C)))),
      b: ids1.map(() => 0), stride: pref.s1 || 1, pad: pref.p1 || 0, act: pref.act1 || 'relu', pool: pref.pool1 || 'none', pst: 2,
      ids: ids1, names: ids1.map((id) => X.K[id][0]), looks: ids1.map((id) => X.K[id][1]),
    }];
    if (pref.l2) {
      const ids2 = (pref.k2 || []).filter((id) => L2[id] && l2ok(id, ids1));
      if (!ids2.length) ids2.push('all');
      const made = ids2.map((id) => L2[id].make(ids1));
      layers.push({
        K: made.map((m) => m.K), b: made.map((m) => m.b), stride: 1, pad: 1, act: pref.act2 || 'relu', pool: pref.pool2 || 'none', pst: 2,
        ids: ids2, names: ids2.map((id) => X.K2[id][0]), looks: ids2.map((id) => X.K2[id][1]),
      });
    }
    return { layers, ch: C === 3 ? 'rgb' : 'gray' };
  }
  /** Диапазон входов задачи: яркость 0…1 переводится в [lo; hi]. */
  function taskRange(s) {
    const xs = s.x.flat(2);
    let lo = Math.min(...xs);
    let hi = Math.max(...xs);
    if (!(hi - lo > 1e-9)) {
      lo = 0;
      hi = 1;
    }
    return { lo, hi };
  }
  /** Сеть задачи на изображении: ядра, сдвиги, шаг, отступ, активация и пулинг из условия. */
  function taskSpec(p, lang) {
    const X = TX(lang);
    const s = p.cnn;
    const F = s.K.length;
    return {
      layers: [{
        K: s.K, b: s.b, stride: s.stride, pad: s.pad, act: s.act, pool: s.pool, pst: s.pstride || 2,
        ids: s.K.map((_, f) => 'f' + f), names: s.K.map((_, f) => (F > 1 ? X.filt(f + 1) : X.filt(1))), looks: null,
      }],
      ch: s.x.length === 2 ? 'rg' : 'gray',
      range: taskRange(s),
    };
  }
  const scaleT = (T, lo, hi) => {
    if (lo === 0 && hi === 1) return T;
    const O = tensor(T.C, T.H, T.W);
    for (let n = 0; n < T.d.length; n++) O.d[n] = lo + T.d[n] * (hi - lo);
    return O;
  };
  /**
   * Проход изображения через сеть: стадии input → (conv → act → pool) по слоям → gap. У стадии — тензор T, статистика,
   * поле зрения rf (сторона квадрата входа) и шаг jump, у свёртки — параметры и умножения. error: 'small' — карта меньше окна.
   */
  function run(spec, X0) {
    const stages = [{ kind: 'input', T: X0, rf: 1, jump: 1 }];
    let cur = X0;
    let rf = 1;
    let jump = 1;
    let error = null;
    spec.layers.some((L, li) => {
      const k = L.K[0][0].length;
      const T = conv(cur, L.K, L.b, L.stride, L.pad);
      if (!T) {
        error = 'small';
        return true;
      }
      rf += (k - 1) * jump;
      jump *= L.stride;
      const from = stages.length - 1;
      stages.push({ kind: 'conv', layer: li + 1, T, K: L.K, b: L.b, s: L.stride, p: L.pad, k, rf, jump, from, names: L.names, looks: L.looks, ids: L.ids,
        params: L.K.length * (cur.C * k * k + 1), mults: L.K.length * T.H * T.W * cur.C * k * k });
      cur = T;
      if (L.act && L.act !== 'id') {
        cur = act(cur, L.act);
        stages.push({ kind: 'act', layer: li + 1, fn: L.act, T: cur, rf, jump, from: stages.length - 1, names: L.names });
      }
      if (L.pool && L.pool !== 'none') {
        const P = pool(cur, L.pool, L.pst || 2);
        if (!P) {
          error = 'small';
          return true;
        }
        rf += jump;
        jump *= L.pst || 2;
        cur = P.T;
        stages.push({ kind: 'pool', layer: li + 1, type: L.pool, ps: L.pst || 2, T: cur, arg: P.arg, rf, jump, from: stages.length - 1, names: L.names });
      }
      return false;
    });
    stages.forEach((S) => { S.st = stats(S.T); });
    const last = stages[stages.length - 1];
    if (!error && last.kind !== 'input') {
      const vals = last.st.per.map((x) => x.mean);
      stages.push({ kind: 'gap', vals, names: last.names, from: stages.length - 1, rf: last.rf, jump: last.jump });
    }
    const convs = stages.filter((S) => S.kind === 'conv');
    return { stages, error, rf: last.rf, params: convs.reduce((a, S) => a + S.params, 0), mults: convs.reduce((a, S) => a + S.mults, 0) };
  }
  /** Сеть задачи целиком на изображении, уменьшенном до входа задачи: движок MC.nnArch.cnn.forward. */
  function taskPass(p, img, inv) {
    const A = MC.nnArch && MC.nnArch.cnn;
    if (!A) return null;
    const s = p.cnn;
    const { lo, hi } = taskRange(s);
    const T = fromImage(img, s.x[0].length, s.x[0][0].length, s.x.length === 2 ? 'rg' : 'gray', inv);
    const x = toNested(T).map((ch) => ch.map((row) => row.map((v) => Math.round((lo + v * (hi - lo)) * 100) / 100)));
    const s2 = Object.assign({}, s, { x });
    const fw = A.forward({ K: s.K, b: s.b, W: s.W, c: s.c }, s2);
    return { x, fw, d: A.dims(s2), lo, hi, s: s2 };
  }

  /* ================================================================== поле зрения и разбор клетки */
  /**
   * Участок, от которого зависит клетка (или прямоугольник клеток) стадии idx, на каждой стадии выше: rects[k] =
   * {r0, r1, q0, q1} (в пределах карты) и raw — без обрезки (выход за край — нулевой отступ).
   */
  function regionBack(R, idx, r0, r1, q0, q1) {
    const rects = [];
    let a = [r0, r1, q0, q1];
    for (let k = idx; k >= 0; k--) {
      const S = R.stages[k];
      const T = S.T;
      if (T) rects[k] = { r0: Math.max(0, a[0]), r1: Math.min(T.H - 1, a[1]), q0: Math.max(0, a[2]), q1: Math.min(T.W - 1, a[3]), raw: a.slice() };
      if (S.kind === 'conv') a = [a[0] * S.s - S.p, a[1] * S.s - S.p + S.k - 1, a[2] * S.s - S.p, a[3] * S.s - S.p + S.k - 1];
      else if (S.kind === 'pool') a = [a[0] * S.ps, a[1] * S.ps + 1, a[2] * S.ps, a[3] * S.ps + 1];
      else if (S.kind === 'gap') {
        const P = R.stages[k - 1].T;
        a = [0, P.H - 1, 0, P.W - 1];
      }
    }
    return rects;
  }
  /**
   * Как посчитана клетка (c, i, j) стадии idx — шаги от неё назад до ближайшей свёртки:
   * input {v, rgb}; conv {win[c][u][v] = {v, pad}, K, prod, sums по каналам, sum, b, z}; act {fn, z, a}; pool {type, cells, pick, v}.
   */
  function cellChain(R, idx, c, i, j) {
    const out = [];
    let k = idx;
    let cc = c;
    let ii = i;
    let jj = j;
    while (k >= 0) {
      const S = R.stages[k];
      if (S.kind === 'input') {
        out.push({ kind: 'input', c: cc, i: ii, j: jj, v: at(S.T, cc, ii, jj), all: Array.from({ length: S.T.C }, (_, q) => at(S.T, q, ii, jj)) });
        break;
      }
      if (S.kind === 'conv') {
        const P = R.stages[S.from].T;
        const win = [];
        const prod = [];
        const sums = [];
        let sum = 0;
        for (let ch = 0; ch < P.C; ch++) {
          const w = [];
          const pr = [];
          let cs = 0;
          for (let u = 0; u < S.k; u++) {
            const wr = [];
            const prr = [];
            for (let v = 0; v < S.k; v++) {
              const r = S.s * ii + u - S.p;
              const q = S.s * jj + v - S.p;
              const pad = r < 0 || r >= P.H || q < 0 || q >= P.W;
              const x = pad ? 0 : at(P, ch, r, q);
              const kv = S.K[cc][ch][u][v];
              wr.push({ v: x, pad, r, q });
              prr.push(pad ? 0 : kv * x);
              if (!pad) {
                cs += kv * x;
                sum += kv * x;
              }
            }
            w.push(wr);
            pr.push(prr);
          }
          win.push(w);
          prod.push(pr);
          sums.push(cs);
        }
        const from = R.stages[S.from];
        out.push({ kind: 'conv', c: cc, i: ii, j: jj, win, K: S.K[cc], prod, sums, sum, b: S.b[cc], z: at(S.T, cc, ii, jj), name: S.names[cc], inNames: from.kind === 'input' ? null : from.names });
        break;
      }
      if (S.kind === 'act') {
        out.push({ kind: 'act', fn: S.fn, c: cc, i: ii, j: jj, z: at(R.stages[S.from].T, cc, ii, jj), a: at(S.T, cc, ii, jj) });
        k = S.from;
        continue;
      }
      if (S.kind === 'pool') {
        const P = R.stages[S.from].T;
        const cells = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([u, v]) => ({ i: S.ps * ii + u, j: S.ps * jj + v, v: at(P, cc, S.ps * ii + u, S.ps * jj + v) }));
        const o = (cc * S.T.H + ii) * S.T.W + jj;
        const pick = S.arg ? S.arg[o] : -1;
        out.push({ kind: 'pool', type: S.type, c: cc, i: ii, j: jj, cells, pick, v: at(S.T, cc, ii, jj) });
        if (pick < 0) break;
        ii = cells[pick].i;
        jj = cells[pick].j;
        k = S.from;
        continue;
      }
      break;
    }
    return out;
  }

  /* ================================================================== пояснения */
  const shapeOf = (T) => (T.C > 1 ? T.C + '×' : '') + T.H + '×' + T.W;
  /** Пояснение к стадии на языке lang — из чисел этого прохода. */
  function explain(R, idx, lang, o) {
    const X = TX(lang);
    const E = X.ex;
    const S = R.stages[idx];
    const f = (v) => fmt(v, lang);
    if (S.kind === 'input') return E.input({ H: S.T.H, W: S.T.W, C: S.T.C, n: int(S.T.H * S.T.W, lang), inv: o && o.inv });
    if (S.kind === 'conv') {
      const P = R.stages[S.from].T;
      const per = S.st.per;
      let top = 0;
      per.forEach((x, n) => { if (x.amax > per[top].amax) top = n; });
      const base = { F: S.T.C, kw: X.kerWord(S.T.C), k: S.k, s: S.s, p: S.p, terms: P.C * S.k * S.k, H: P.H, W: P.W, Ho: S.T.H, Wo: S.T.W, top: S.names[top], topMax: f(per[top].amax) };
      const neg = S.b.findIndex((b) => b < 0);
      return (S.layer > 1 ? E.conv2(Object.assign(base, { C: P.C })) : E.conv(base)) + (neg >= 0 ? E.biasNeg({ name: S.names[neg], b: f(S.b[neg]) }) : '');
    }
    if (S.kind === 'act') return S.fn === 'relu' ? E.relu({ zero: pct(S.st.all.zero, lang) }) : (E[S.fn] || (() => ''))({});
    if (S.kind === 'pool') {
      const P = R.stages[S.from];
      const ratio = (P.T.H * P.T.W) / (S.T.H * S.T.W);
      return E.pool({ type: S.type, ps: S.ps, H: P.T.H, W: P.T.W, Ho: S.T.H, Wo: S.T.W, ratio: fmt(ratio, lang, 1), m1: f(P.st.all.max), m2: f(S.st.all.max) });
    }
    if (S.kind === 'gap') {
      let top = 0;
      S.vals.forEach((v, n) => { if (v > S.vals[top]) top = n; });
      return E.gap({ F: S.vals.length, nw: E.numW(S.vals.length), top: S.names[top], v: f(S.vals[top]) });
    }
    return '';
  }
  /** Поле зрения последней карты — одной фразой. */
  function rfText(R, lang) {
    const X0 = R.stages[0].T;
    const rf = Math.min(R.rf, X0.H);
    return TX(lang).ex.rf({ rf, share: pct(Math.min(1, R.rf / X0.W), lang) });
  }
  /** Сводка прохода для сравнения: стадии (вид, имя, форма, нули, максимум), поле зрения, умножения. */
  function summary(R, lang) {
    const X = TX(lang);
    const two = R.stages.filter((S) => S.kind === 'conv').length > 1;
    return {
      rf: R.rf, mults: R.mults,
      st: R.stages.filter((S) => S.T).map((S) => ({ key: S.kind + (S.layer || ''), name: S.kind === 'input' ? X.stage.input : S.kind === 'conv' ? X.stage.conv(S.layer) : (S.kind === 'act' ? X.stage.act(X.ACT[S.fn]) : X.stage.pool(S.type)) + (two ? ', ' + X['l' + S.layer].toLowerCase() : ''), shape: shapeOf(S.T), zero: S.st.all.zero, max: S.st.all.max })),
    };
  }
  /** «Что изменилось»: свойство «было → стало», затем формы карт, нули после ReLU, максимум, поле зрения и умножения. */
  function diff(a, b, ch, lang) {
    if (!a || !b) return [];
    const X = TX(lang);
    const lines = [];
    if (ch) lines.push(X.prop[ch.key] + ': ' + ch.from + ' → ' + ch.to + '.');
    let shapes = 0;
    b.st.forEach((s) => {
      const o = a.st.find((x) => x.key === s.key);
      if (!o) return;
      if (o.shape !== s.shape) {
        lines.push(X.dShape(s.name, o.shape, s.shape));
        shapes++;
      } else if (/^act/.test(s.key) && Math.abs(o.zero - s.zero) >= 0.01) lines.push(X.dZero(s.name, pct(o.zero, lang), pct(s.zero, lang)));
      else if (/^(conv|pool)/.test(s.key) && Math.abs(o.max - s.max) > 1e-9 * Math.max(1, Math.abs(o.max)) && lines.length < 6) lines.push(X.dMax(s.name, fmt(o.max, lang), fmt(s.max, lang)));
    });
    if (a.rf !== b.rf) lines.push(X.dRf(a.rf + '×' + a.rf, b.rf + '×' + b.rf));
    if (a.mults !== b.mults) lines.push(X.dMul(int(a.mults, lang), int(b.mults, lang)));
    if (!shapes && lines.length < 2) lines.push(X.dSame);
    return lines;
  }

  /* ================================================================== опыты */
  /** Mulberry32 — шум опыта одинаковый при каждом запуске. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Сдвиг содержимого вправо на dx и вниз на dy; освободившиеся клетки повторяют край — новых краёв не появляется. */
  function shiftT(T, dx, dy) {
    const O = tensor(T.C, T.H, T.W);
    for (let c = 0; c < T.C; c++) {
      for (let i = 0; i < T.H; i++) {
        for (let j = 0; j < T.W; j++) O.d[(c * T.H + i) * T.W + j] = at(T, c, Math.max(0, i - (dy || 0)), Math.max(0, j - (dx || 0)));
      }
    }
    return O;
  }
  /** Гауссов шум σ на каждой клетке (Бокс — Мюллер на Mulberry32, зерно seed). */
  function noiseT(T, sigma, seed) {
    const rnd = mulberry32(seed == null ? 7 : seed);
    const O = tensor(T.C, T.H, T.W);
    for (let n = 0; n < T.d.length; n++) {
      const u = Math.max(1e-12, rnd());
      const v = rnd();
      O.d[n] = T.d[n] + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    return O;
  }
  /** Одна карта тензора и разность B − A (формы равны). */
  function chan(T, c) {
    const O = tensor(1, T.H, T.W);
    O.d.set(T.d.subarray(c * T.H * T.W, (c + 1) * T.H * T.W));
    return O;
  }
  function subT(A, B) {
    const O = tensor(A.C, A.H, A.W);
    for (let n = 0; n < A.d.length; n++) O.d[n] = B.d[n] - A.d[n];
    return O;
  }
  /** Относительное изменение ‖B − A‖ / ‖A‖ по всем клеткам (вектор или тензор). */
  function relChange(A, B) {
    const a = A.d || A;
    const b = B.d || B;
    let s = 0;
    let e = 0;
    for (let n = 0; n < a.length; n++) {
      s += a[n] * a[n];
      e += (b[n] - a[n]) * (b[n] - a[n]);
    }
    if (s < 1e-24) return e < 1e-24 ? 0 : 1;
    return Math.sqrt(e / s);
  }
  const amaxT = (T) => {
    let m = 0;
    for (let n = 0; n < T.d.length; n++) if (Math.abs(T.d[n]) > m) m = Math.abs(T.d[n]);
    return m;
  };
  const maxT = (T) => {
    let m = -Infinity;
    for (let n = 0; n < T.d.length; n++) if (T.d[n] > m) m = T.d[n];
    return m;
  };
  const meanT = (T) => T.d.reduce((a, v) => a + v, 0) / T.d.length;
  const shareT = (T, ok) => {
    let k = 0;
    for (let n = 0; n < T.d.length; n++) if (ok(T.d[n])) k++;
    return k / T.d.length;
  };
  const rmsT = (T) => Math.sqrt(T.d.reduce((a, v) => a + v * v, 0) / T.d.length);
  /** Заметные клетки: |отклик| больше четверти наибольшего на этой карте. */
  const visShare = (T) => {
    const m = amaxT(T);
    return m < 1e-12 ? 0 : shareT(T, (v) => Math.abs(v) > 0.25 * m);
  };
  /** Среднее |v| по крайним клеткам карты (ring) или по внутренним (!ring), по всем каналам. */
  function ringMean(T, ring) {
    let s = 0;
    let n = 0;
    for (let c = 0; c < T.C; c++) {
      for (let i = 0; i < T.H; i++) {
        for (let j = 0; j < T.W; j++) {
          const edge = i === 0 || j === 0 || i === T.H - 1 || j === T.W - 1;
          if (edge !== ring) continue;
          s += Math.abs(at(T, c, i, j));
          n++;
        }
      }
    }
    return n ? s / n : 0;
  }
  /**
   * Самые сильные клетки карты c: по убыванию, только положительные, никакие две не ближе sep клеток по строке и столбцу
   * сразу (иначе пять лучших окажутся соседями одного пика).
   */
  function topCells(T, c, n, sep) {
    const N = T.H * T.W;
    const idx = [];
    for (let k = 0; k < N; k++) if (T.d[c * N + k] > 1e-12) idx.push(k);
    idx.sort((x, y) => T.d[c * N + y] - T.d[c * N + x] || x - y);
    const out = [];
    for (const k of idx) {
      const i = Math.floor(k / T.W);
      const j = k % T.W;
      if (out.some((q) => Math.abs(q.i - i) < sep && Math.abs(q.j - j) < sep)) continue;
      out.push({ i, j, v: T.d[c * N + k] });
      if (out.length >= n) break;
    }
    return out;
  }
  /** Срезы одного фильтра [C][k][k]: сумма чисел и сумма квадратов; perC — ядро k×k, поделённое на C каналов. */
  const kSum = (K) => K.flat(2).reduce((a, v) => a + v, 0);
  const kSq = (K) => K.flat(2).reduce((a, v) => a + v * v, 0);
  const perC = (K3, C) => Array.from({ length: C }, () => K3.map((r) => r.map((v) => v / C)));
  /** Название стадии для подписей и опытов (у двух свёрточных слоёв — с номером слоя у активации и пулинга). */
  function stageName(S, X, two) {
    if (S.kind === 'input') return X.stage.input;
    if (S.kind === 'conv') return X.stage.conv(S.layer);
    if (S.kind === 'gap') return X.stage.gap;
    return (S.kind === 'act' ? X.stage.act(X.ACT[S.fn]) : X.stage.pool(S.type)) + (two ? ', ' + X['l' + S.layer].toLowerCase() : '');
  }
  const EXP_IDS = ['ker', 's', 'p', 'act', 'pool', 'size', 'shift', 'noise'];
  const EXP_SIZES = [32, 64, 128];
  /**
   * Основа опыта: первый слой сети spec, его фильтр f и вход нужного размера. o = {size, inv, f, rf}.
   * raw0 — яркость 0…1 (для шума и подписей), X0 — то, что получает сеть (у задачи — в диапазоне её входов).
   */
  function expBase(spec, img, o) {
    const L = spec.layers[0];
    const raw = (n) => fromImage(img, n, n, spec.ch, o.inv);
    const sc = (T) => (spec.range ? scaleT(T, spec.range.lo, spec.range.hi) : T);
    const raw0 = raw(o.size);
    const f = Math.max(0, Math.min(L.K.length - 1, o.f || 0));
    return {
      spec, L, f, K: [L.K[f]], b: [L.b[f]], name: L.names[f], id: L.ids[f], s: L.stride, p: L.pad, act: L.act || 'id', pool: L.pool || 'none', pst: L.pst || 2,
      raw0, X0: sc(raw0), mk: (n) => sc(raw(n)), sc, size: o.size, rf: o.rf, C: raw0.C, k: L.K[0][0].length, range: spec.range || { lo: 0, hi: 1 },
      classic: !spec.range,
    };
  }
  /**
   * Опыт id: одно свойство первого слоя меняется, остальное — как в сети. Возвращает {id, tiles, text, bars?}:
   * tiles — карты вариантов {key, label, T, c, kind: map | image | rgb, facts: [[подпись, значение]], now, apply, plot};
   * text — вывод из чисел этого изображения; bars — изменение каждой стадии (опыт «Сдвиг»). opt = {d, sigma}.
   */
  function experiment(id, B, lang, opt) {
    const X = TX(lang);
    const E = X.exp;
    const F = E.f;
    const f = (v, d) => fmt(v, lang, d);
    const pc = (v) => pct(v, lang);
    const pr = (a, b) => (Math.round(a * 100) === Math.round(b * 100) ? pc(a) : Math.round(a * 100) + '–' + pc(b));
    const cv = (T, s, p) => conv(T, B.K, B.b, s, p);
    const mul = (Z) => Z.H * Z.W * B.C * B.k * B.k;
    const tile = (o) => Object.assign({ c: 0, kind: 'map', facts: [], now: false, apply: null }, o);
    const o = opt || {};
    if (id === 'ker') {
      const tiles = KIDS.map((kid) => {
        const Z = conv(B.X0, [perC(KER[kid], B.C)], [0], B.s, B.p);
        const sum = kSum([KER[kid]]);
        const vis = visShare(Z);
        return tile({ key: kid, label: X.K[kid][0], T: Z, sum, vis, kern: KER[kid], facts: [[F.sum, f(sum, 2)], [F.vis, pc(vis)]], now: B.classic && B.L.ids.includes(kid), apply: B.classic ? { key: 'k1', v: kid } : null });
      });
      // Сеть из задачи: первым — её ядро, с тем же входом, шагом и отступом (в общие выводы о сумме 0 и 1 не идёт).
      if (!B.classic) {
        const Z = cv(B.X0, B.s, B.p);
        tiles.unshift(tile({ key: 'task', label: B.name, T: Z, sum: NaN, vis: visShare(Z), kern: B.K[0][0], facts: [[F.sum, f(kSum(B.K[0]), 2)], [F.vis, pc(visShare(Z))]], now: true }));
      }
      const det = tiles.filter((t) => Math.abs(t.sum) < 1e-9).map((t) => t.vis);
      const keep = tiles.filter((t) => Math.abs(t.sum - 1) < 1e-9).map((t) => t.vis);
      return { id, tiles, text: E.ker({ n: tiles.length, det: pr(Math.min(...det), Math.max(...det)), keep: pr(Math.min(...keep), Math.max(...keep)), many: Math.max(...det) > 0.2 }), note: E.visDef };
    }
    if (id === 's') {
      const Z1 = cv(B.X0, 1, B.p);
      const Z2 = cv(B.X0, 2, B.p);
      let match = 0;
      for (let i = 0; i < Z2.H; i++) for (let j = 0; j < Z2.W; j++) if (at(Z2, 0, i, j) === at(Z1, 0, 2 * i, 2 * j)) match++;
      const m = [mul(Z1), mul(Z2)];
      const x = [amaxT(Z1), amaxT(Z2)];
      const tiles = [Z1, Z2].map((Z, n) => tile({ key: n + 1, label: X.stride + ' ' + (n + 1), T: Z, facts: [[F.shape, shapeOf(Z)], [F.mults, int(m[n], lang)], [F.max, f(x[n])]], now: B.s === n + 1, apply: B.classic ? { key: 's1', v: n + 1 } : null }));
      return { id, tiles, text: E.s({ match: int(match, lang), n: int(Z2.H * Z2.W, lang), a: shapeOf(Z1), b: shapeOf(Z2), r: X.times(m[0] / m[1]), m1: int(m[0], lang), m2: int(m[1], lang), x1: f(x[0]), x2: f(x[1]), lost: x[1] < 0.9 * x[0] }) };
    }
    if (id === 'p') {
      const Z = [cv(B.X0, B.s, 0), cv(B.X0, B.s, 1)];
      const x = Z.map((T) => ringMean(T, true));
      const e = ringMean(B.raw0, true);
      const eps = 1e-6 + 0.02 * amaxT(Z[1]);
      const v = x[1] > 1.5 * x[0] + eps ? 'frame' : x[1] < 0.67 * x[0] - eps ? 'dark' : e < 0.15 ? 'black' : 'same';
      const tiles = Z.map((T, n) => tile({ key: n, label: X.pad + ' ' + n, T, facts: [[F.shape, shapeOf(T)], [F.edge, f(x[n])], [F.inner, f(ringMean(T, false))]], now: B.p === n, apply: B.classic ? { key: 'p1', v: n } : null }));
      return { id, tiles, text: E.p({ a: shapeOf(Z[1]), b: shapeOf(Z[0]), keep: Z[1].H === B.X0.H && Z[1].W === B.X0.W, e: f(e), x1: f(x[1]), x0: f(x[0]), v }) };
    }
    if (id === 'act') {
      const Z = cv(B.X0, B.s, B.p);
      const A = { id: Z, relu: act(Z, 'relu'), sig: act(Z, 'sig'), tanh: act(Z, 'tanh') };
      const neg = shareT(Z, (v) => v < -1e-12);
      const zero = shareT(A.relu, (v) => v < 1e-12);
      const satS = shareT(A.sig, (v) => v < 0.05 || v > 0.95);
      const satT = shareT(A.tanh, (v) => Math.abs(v) > 0.95);
      const lo = Math.min(...Z.d);
      const hi = Math.max(...Z.d);
      const rg = (T) => X.range(f(Math.min(...T.d)), f(Math.max(...T.d)));
      const facts = {
        id: [[F.range, rg(Z)], [F.neg, pc(neg)]],
        relu: [[F.range, rg(A.relu)], [F.zero, pc(zero)]],
        sig: [[F.range, rg(A.sig)], [F.flat, '0 → ' + f(0.5)], [F.sat, pc(satS)]],
        tanh: [[F.range, rg(A.tanh)], [F.sat, pc(satT)]],
      };
      const tiles = ['id', 'relu', 'sig', 'tanh'].map((fn) => tile({ key: fn, label: fn === 'id' ? E.noAct : X.ACT[fn], T: A[fn], facts: facts[fn], plot: { fn, lo, hi }, now: B.act === fn, apply: B.classic ? { key: 'act1', v: fn } : null }));
      return { id, tiles, text: E.act({ neg: pc(neg), satS: pc(satS), satT: pc(satT), s0: satS < 0.005, t0: satT < 0.005, rS: rg(A.sig), rT: rg(A.tanh) }) };
    }
    if (id === 'pool') {
      const fn = B.act;
      const A = act(cv(B.X0, B.s, B.p), fn);
      const As = act(cv(shiftT(B.X0, 1, 0), B.s, B.p), fn);
      const P = { none: A, max: pool(A, 'max', B.pst).T, avg: pool(A, 'avg', B.pst).T };
      const Ps = { none: As, max: pool(As, 'max', B.pst).T, avg: pool(As, 'avg', B.pst).T };
      const ch = { none: relChange(P.none, Ps.none), max: relChange(P.max, Ps.max), avg: relChange(P.avg, Ps.avg) };
      const tiles = ['none', 'max', 'avg'].map((t) => tile({ key: t, label: t === 'none' ? E.noPool : X[t], T: P[t], facts: [[F.shape, shapeOf(P[t])], [F.peak, f(maxT(P[t]))], [F.mean, f(meanT(P[t]), 3)], [F.moved, pc(ch[t])]], now: B.pool === t, apply: B.classic ? { key: 'pool1', v: t } : null }));
      return {
        id, tiles,
        text: E.pool({ a: shapeOf(A), b: shapeOf(P.max), m0: f(maxT(A)), mMax: f(maxT(P.max)), mAvg: f(maxT(P.avg)), a0: f(meanT(A), 3), aMax: f(meanT(P.max), 3), low: maxT(P.avg) < 0.97 * maxT(P.max),
          c0: pc(ch.none), cMax: pc(ch.max), cAvg: pc(ch.avg), ok: ch.max < ch.none && ch.avg < ch.none }),
      };
    }
    if (id === 'size') {
      const rows = EXP_SIZES.map((n) => {
        const Z = cv(B.mk(n), B.s, B.p);
        return { n, Z, m: mul(Z), cover: B.k / n };
      });
      const cov = (x) => f(100 * x, 1) + (lang === 'en' ? '%' : '\u00a0%');
      const tiles = rows.map((r) => tile({ key: r.n, label: r.n + '×' + r.n, T: r.Z, facts: [[F.shape, shapeOf(r.Z)], [F.mults, int(r.m, lang)], [F.cover, cov(r.cover)]], now: B.size === r.n, apply: { key: 'size', v: r.n } }));
      const a = rows[0];
      const b = rows[rows.length - 1];
      return { id, tiles, text: E.size({ k: B.k, n0: a.n, n1: b.n, c0: cov(a.cover), c1: cov(b.cover), m0: int(a.m, lang), m1: int(b.m, lang), r: X.times(b.m / a.m), rf: B.rf }) };
    }
    if (id === 'shift') {
      const d = o.d || 1;
      const Ra = run(B.spec, B.X0);
      const Rb = run(B.spec, shiftT(B.X0, d, 0));
      if (Ra.error || Rb.error) return { id, error: 'small', tiles: [], text: '' };
      const two = Ra.stages.filter((S) => S.kind === 'conv').length > 1;
      const bars = Ra.stages.map((S, k) => ({ k, name: stageName(S, X, two), v: S.kind === 'gap' ? relChange(S.vals, Rb.stages[k].vals) : relChange(S.T, Rb.stages[k].T) }));
      const S1 = Ra.stages[1];
      const Za = S1.T;
      const Zb = Rb.stages[1].T;
      let eq = 'stride';
      let n = 0;
      if (d % S1.s === 0) {
        const dj = d / S1.s;
        let ok = 0;
        const W = Ra.stages[0].T.W;
        const c = Math.min(B.f, Za.C - 1);
        for (let i = 0; i < Za.H; i++) {
          for (let j = 0; j + dj < Za.W; j++) {
            if (S1.s * j - S1.p < 0 || S1.s * j - S1.p + S1.k - 1 > W - 1 - d) continue;
            n++;
            if (at(Zb, c, i, j + dj) === at(Za, c, i, j)) ok++;
          }
        }
        eq = n && ok === n ? 'yes' : 'none';
      }
      const pools = bars.filter((x) => Ra.stages[x.k].kind === 'pool').map((x) => pc(x.v));
      const c1 = bars[1].v;
      const cg = bars[bars.length - 1].v;
      const lastK = Ra.stages.length - 2;
      const L = Ra.stages[lastK];
      const fIdx = Math.min(B.f, Za.C - 1);
      const tiles = [
        tile({ key: 'in', label: E.diffOf(X.stage.input), T: subT(chan(Ra.stages[0].T, 0), chan(Rb.stages[0].T, 0)), facts: [[F.changed, pc(bars[0].v)]] }),
        tile({ key: 'c1', label: E.diffOf(X.stage.conv(1) + ' · ' + S1.names[fIdx]), T: subT(chan(Za, fIdx), chan(Zb, fIdx)), facts: [[F.changed, pc(c1)]] }),
      ];
      if (lastK > 1) tiles.push(tile({ key: 'last', label: E.diffOf(stageName(L, X, two) + ' · ' + L.names[0]), T: subT(chan(L.T, 0), chan(Rb.stages[lastK].T, 0)), facts: [[F.changed, pc(bars[lastK].v)]] }));
      return { id, tiles, bars, eq, n, text: E.shift({ d, eq, n: int(n, lang), nN: n, s: S1.s, c0: pc(bars[0].v), c1: pc(c1), pools, cg: pc(cg), inv: cg < c1 / 2, g0: cg < 0.005, r: X.times(c1 / Math.max(cg, 1e-9)) }) };
    }
    if (id === 'noise') {
      const sg = o.sigma || 0.1;
      const se = sg * (B.range.hi - B.range.lo);
      const noisy = noiseT(B.raw0, sg, 7);
      const Xn = B.sc(noisy);
      const Kb = [perC(KER.blur, B.C)];
      const isBlur = B.classic && B.id === 'blur';
      const Z = cv(B.X0, B.s, B.p);
      const Zn = cv(Xn, B.s, B.p);
      const meas = rmsT(subT(Z, Zn));
      const q = kSq(B.K[0]);
      const g = Math.sqrt(q);
      const Zb = conv(B.X0, Kb, [0], B.s, B.p);
      const Zbn = conv(Xn, Kb, [0], B.s, B.p);
      const mb = rmsT(subT(Zb, Zbn));
      const pb = se * Math.sqrt(kSq(Kb[0]));
      const tiles = [
        tile({ key: 'in', label: E.inputN, T: noisy, kind: B.C === 3 ? 'rgb' : 'image', facts: [[F.sigma, f(sg)]] }),
        tile({ key: 'z', label: E.mapOf(B.name) + ' · ' + E.clean, T: Z, facts: [[F.max, f(amaxT(Z))]] }),
        tile({ key: 'zn', label: E.mapOf(B.name) + ' · ' + E.withNoise, T: Zn, facts: [[F.noise, f(meas, 3)], [F.pred, f(se * g, 3)]] }),
      ];
      if (!isBlur) tiles.push(tile({ key: 'bn', label: E.mapOf(X.K.blur[0]) + ' · ' + E.withNoise, T: Zbn, facts: [[F.noise, f(mb, 3)], [F.pred, f(pb, 3)]] }));
      return {
        id, tiles, meas, pred: se * g, mb, pb,
        text: E.noise({ s: f(se), s0: f(sg), sc: Math.abs(se - sg) > 1e-9, t: B.C * B.k * B.k, name: B.name, q: f(q, 3), g: f(g, 2), up: g > 1, meas: f(meas, 3), pred: f(se * g, 3), mb: f(mb, 3), pb: f(pb, 3), blur: isBlur }),
      };
    }
    return { id, tiles: [], text: '' };
  }

  /* ================================================================== текущая задача */
  let curTask = null;
  const subs = new Set();
  function setProblem(p) {
    if (!p || !p.cnn) return;
    curTask = p;
    subs.forEach((fn) => fn('set'));
  }
  function useProblem(p) {
    setProblem(p);
    subs.forEach((fn) => fn('use'));
    const sec = doc && doc.getElementById('cnn-test');
    if (sec) sec.scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  /** Ссылка в карточке задачи: «Тест CNN» с ядрами этой задачи (в контрольной её нет). */
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('cn-test')) return null;
    setProblem(p);
    const lang = (ctx && ctx.lang) || MC.lang || 'ru';
    const b = MC.ui.button(TX(lang).link, { small: true, icon: 'image', onclick: () => useProblem(p) });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }

  /* ================================================================== интерфейс */
  const DEF = {
    sample: 'house', size: 64, color: 'gray', invert: false, src: 'classic', k1: ['vedge', 'hedge', 'diag', 'outline'],
    custom: [[0, 0, 0], [0, 1, 0], [0, 0, 0]], s1: 1, p1: 0, act1: 'relu', pool1: 'max', l2: true, k2: ['all', 'corner', 'vh'], act2: 'relu', pool2: 'max',
    pal: 'sign', scale: 'map', brush: 'thick', big: false, exp: 'ker', expK: 0, expD: 1, expN: 0.1,
  };
  const SIZES = [32, 48, 64, 96, 128];

  function mount(host, o) {
    const lang = (o && o.lang) || MC.lang || 'ru';
    const X = TX(lang);
    const H = MC.h;
    const btn = MC.ui.button;
    const f = (v, d) => fmt(v, lang, d);
    const saved = (MC.storage && MC.storage.get('cnn-test', {})) || {};
    const pref = Object.assign({}, DEF, saved);
    if (!SIZES.includes(pref.size)) pref.size = DEF.size;
    if (!SIDS.includes(pref.sample)) pref.sample = DEF.sample;
    if (!Array.isArray(pref.custom) || pref.custom.length !== 3) pref.custom = DEF.custom.map((r) => r.slice());
    if (!EXP_IDS.includes(pref.exp)) pref.exp = DEF.exp;
    if (![1, 2, 4].includes(pref.expD)) pref.expD = DEF.expD;
    if (![0.05, 0.1, 0.2].includes(pref.expN)) pref.expN = DEF.expN;
    if (!(pref.expK >= 0 && pref.expK < 6)) pref.expK = 0;
    const save = () => MC.storage && MC.storage.set('cnn-test', pref);
    const reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let src = { kind: 'sample' };
    let file = null;
    let R = null;
    let prevSum = null;
    let change = null;
    let colors = null;
    let pinned = null;
    let anim = null;
    let task = curTask;
    let lastSpec = null;
    let expMsg = false;
    const tiles = [];
    const openTops = new Set();

    /* ---------- изображение */
    const origCv = H('canvas', { class: 'ct-orig', width: 128, height: 128, 'aria-label': X.orig });
    const drawCv = H('canvas', { class: 'ct-drawcv', width: 256, height: 256, hidden: true, 'aria-label': X.draw });
    const fileIn = H('input', { type: 'file', accept: 'image/*', hidden: true });
    const imgMsg = H('p', { class: 'ct-msg', role: 'status', 'aria-live': 'polite' });
    const sampleRow = H('div', { class: 'ct-samples', role: 'radiogroup', 'aria-label': X.samples });
    const thumbs = {};
    SIDS.forEach((id) => {
      const cv = H('canvas', { width: 48, height: 48 });
      const im = sample(id, 48);
      cv.getContext('2d').putImageData(new root.ImageData(im.data, 48, 48), 0, 0);
      const b = H('button', { type: 'button', class: 'ct-sample', role: 'radio', 'aria-checked': 'false', title: X.S[id] }, cv, H('span', null, X.S[id]));
      b.addEventListener('click', () => {
        const from = srcName();
        src = { kind: 'sample' };
        pref.sample = id;
        drawCv.hidden = true;
        setChange('sample', from, X.S[id]);
        refreshImg();
      });
      thumbs[id] = b;
      sampleRow.append(b);
    });
    const upBtn = btn(X.upload, { small: true, icon: 'upload', onclick: () => fileIn.click() });
    const drawBtn = btn(X.draw, { small: true, icon: 'pencil', onclick: () => startDraw() });
    const clearBtn = btn(X.clear, { small: true, icon: 'reset', onclick: () => clearDraw() });
    clearBtn.hidden = true;
    const brushSeg = seg(X.brush, [['thin', X.thin], ['thick', X.thick]], () => pref.brush, (v) => { pref.brush = v; save(); });
    brushSeg.hidden = true;
    const srcName = () => (src.kind === 'file' ? X.fileN(file.name) : src.kind === 'draw' ? X.drawn : X.S[pref.sample]);

    function seg(label, opts, get, set, cls) {
      const g = H('div', { class: 'tr-seg ct-seg' + (cls ? ' ' + cls : ''), role: 'radiogroup', 'aria-label': label });
      const draw = () => g.replaceChildren(...opts.map(([v, t, dis]) => {
        const on = get() === v;
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(on), disabled: !!dis || null }, t);
        b.addEventListener('click', () => {
          if (get() === v) return;
          set(v);
          draw();
        });
        return b;
      }));
      draw();
      const wrap = H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, label), g);
      wrap.redraw = (o2) => {
        if (o2) opts = o2;
        draw();
      };
      return wrap;
    }
    const setChange = (key, from, to) => { change = { key, from: String(from), to: String(to) }; };
    const prop = (key, label, v) => {
      const from = label(pref[key]);
      pref[key] = v;
      setChange(key, from, label(v));
      save();
      compute();
    };

    const sizeSeg = seg(X.size, SIZES.map((n) => [n, n + '×' + n]), () => pref.size, (v) => prop('size', (n) => n + '×' + n, v));
    const colorSeg = seg(X.color, [['gray', X.gray], ['rgb', X.rgb]], () => pref.color, (v) => prop('color', (c) => X[c], v));
    const invBox = H('input', { type: 'checkbox', checked: pref.invert || null });
    invBox.addEventListener('change', () => prop('invert', (b) => X.onOff[b ? 1 : 0], invBox.checked));
    const invLbl = H('label', { class: 'ct-check' }, invBox, X.invert);

    const imgBox = H('div', { class: 'ct-imgbox' },
      H('h3', null, X.img),
      H('div', { class: 'ct-lbl' }, X.samples), sampleRow,
      H('div', { class: 'ct-acts' }, upBtn, drawBtn, clearBtn, brushSeg), fileIn,
      H('div', { class: 'ct-drop' }, H('div', { class: 'ct-origw' }, origCv, drawCv), H('p', { class: 'ct-muted' }, X.dropHint)),
      imgMsg, sizeSeg, colorSeg, invLbl,
      H('p', { class: 'ct-muted ct-priv' }, X.priv));

    fileIn.addEventListener('change', () => { if (fileIn.files && fileIn.files[0]) readFile(fileIn.files[0]); fileIn.value = ''; });
    const dropZone = imgBox;
    ['dragenter', 'dragover'].forEach((t) => dropZone.addEventListener(t, (e) => { e.preventDefault(); dropZone.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach((t) => dropZone.addEventListener(t, () => dropZone.classList.remove('drag')));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      const fl = e.dataTransfer && [...e.dataTransfer.files].find((x) => /^image\//.test(x.type));
      if (fl) readFile(fl);
    });
    doc.addEventListener('paste', (e) => {
      if (!box.isConnected) return;
      const t = e.target;
      if (t && (t.closest && t.closest('input, textarea, [contenteditable]'))) return;
      const it = e.clipboardData && [...e.clipboardData.items].find((x) => /^image\//.test(x.type));
      if (!it) return;
      const fl = it.getAsFile();
      if (fl) {
        e.preventDefault();
        readFile(fl);
      }
    });
    function readFile(fl) {
      const url = root.URL.createObjectURL(fl);
      const im = new root.Image();
      im.onload = () => {
        const sc = Math.min(1, 512 / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.max(1, Math.round(im.naturalWidth * sc));
        const h = Math.max(1, Math.round(im.naturalHeight * sc));
        const cv = H('canvas', { width: w, height: h });
        const cx = cv.getContext('2d');
        cx.fillStyle = '#fff';
        cx.fillRect(0, 0, w, h);
        cx.drawImage(im, 0, 0, w, h);
        root.URL.revokeObjectURL(url);
        const from = srcName();
        file = { name: fl.name || 'image', img: { w, h, data: cx.getImageData(0, 0, w, h).data } };
        src = { kind: 'file' };
        drawCv.hidden = true;
        imgMsg.textContent = '';
        setChange('sample', from, srcName());
        refreshImg();
      };
      im.onerror = () => {
        root.URL.revokeObjectURL(url);
        imgMsg.textContent = X.badFile;
      };
      im.src = url;
    }
    /* рисование */
    const dctx = drawCv.getContext('2d');
    function clearDraw() {
      dctx.fillStyle = '#fff';
      dctx.fillRect(0, 0, 256, 256);
      compute();
    }
    function startDraw() {
      const from = srcName();
      if (src.kind !== 'draw') {
        dctx.fillStyle = '#fff';
        dctx.fillRect(0, 0, 256, 256);
      }
      src = { kind: 'draw' };
      drawCv.hidden = false;
      imgMsg.textContent = X.drawHint;
      setChange('sample', from, X.drawn);
      refreshImg();
    }
    let drawing = null;
    let drawQ = 0;
    const dpos = (e) => {
      const r = drawCv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 256, ((e.clientY - r.top) / r.height) * 256];
    };
    drawCv.addEventListener('pointerdown', (e) => {
      drawing = dpos(e);
      drawCv.setPointerCapture(e.pointerId);
      e.preventDefault();
      stroke(drawing, drawing);
    });
    drawCv.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const p = dpos(e);
      stroke(drawing, p);
      drawing = p;
    });
    ['pointerup', 'pointercancel'].forEach((t) => drawCv.addEventListener(t, () => { drawing = null; }));
    function stroke(a, b) {
      dctx.strokeStyle = '#111';
      dctx.lineCap = 'round';
      dctx.lineWidth = pref.brush === 'thin' ? 9 : 20;
      dctx.beginPath();
      dctx.moveTo(a[0], a[1]);
      dctx.lineTo(b[0] + 0.01, b[1]);
      dctx.stroke();
      if (!drawQ) drawQ = root.requestAnimationFrame(() => { drawQ = 0; compute(); });
    }
    function curImage() {
      if (src.kind === 'file' && file) return file.img;
      if (src.kind === 'draw') return { w: 256, h: 256, data: dctx.getImageData(0, 0, 256, 256).data };
      return sample(pref.sample, SN);
    }
    let imgCache = null;
    function refreshImg() {
      imgCache = null;
      Object.entries(thumbs).forEach(([id, b]) => b.setAttribute('aria-checked', String(src.kind === 'sample' && pref.sample === id)));
      clearBtn.hidden = src.kind !== 'draw';
      brushSeg.hidden = src.kind !== 'draw';
      origCv.hidden = src.kind === 'draw';
      save();
      compute();
    }
    function image() {
      if (src.kind === 'draw') return curImage();
      if (!imgCache) imgCache = curImage();
      return imgCache;
    }

    /* ---------- сеть */
    const netBox = H('div', { class: 'ct-netbox' });
    const srcSeg = seg(X.src, [['classic', X.classic], ['task', X.task]], () => pref.src, (v) => prop('src', (x) => (x === 'task' ? X.task : X.classic), v));
    const taskNote = H('p', { class: 'ct-muted ct-tnote' });
    const kerRow = H('div', { class: 'ct-kers', role: 'group', 'aria-label': X.kernels });
    const custBox = H('div', { class: 'ct-cust' });
    const l2Box = H('div', { class: 'ct-l2' });
    const k2Row = H('div', { class: 'ct-kers', role: 'group', 'aria-label': X.kernels });
    const s1Seg = seg(X.stride, [[1, '1'], [2, '2']], () => pref.s1, (v) => prop('s1', String, v));
    const p1Seg = seg(X.pad, [[0, '0'], [1, '1']], () => pref.p1, (v) => prop('p1', String, v));
    const actOpts = ['id', 'relu', 'sig', 'tanh'].map((a) => [a, X.ACT[a]]);
    const poolOpts = [['none', X.none], ['max', X.max], ['avg', X.avg]];
    const poolLbl = (v) => (v === 'none' ? X.none : X[v]);
    const a1Seg = seg(X.act, actOpts, () => pref.act1, (v) => prop('act1', (a) => X.ACT[a], v));
    const pl1Seg = seg(X.pool, poolOpts, () => pref.pool1, (v) => prop('pool1', poolLbl, v));
    const a2Seg = seg(X.act, actOpts, () => pref.act2, (v) => prop('act2', (a) => X.ACT[a], v));
    const pl2Seg = seg(X.pool, poolOpts, () => pref.pool2, (v) => prop('pool2', poolLbl, v));
    const l2Chk = H('input', { type: 'checkbox', checked: pref.l2 || null });
    l2Chk.addEventListener('change', () => {
      prop('l2', (b) => X.onOff[b ? 1 : 0], l2Chk.checked);
      drawNet();
    });
    const palSeg = seg(X.pal, [['sign', X.palSign], ['gray', X.palGray]], () => pref.pal, (v) => { pref.pal = v; save(); paintAll(); paintExp(); });
    const scSeg = seg(X.scale, [['map', X.scMap], ['layer', X.scLayer]], () => pref.scale, (v) => { pref.scale = v; save(); paintAll(); paintExp(); });
    const bigSeg = seg(X.big, [[false, X.bigN], [true, X.bigY]], () => !!pref.big, (v) => { pref.big = v; save(); box.classList.toggle('big', v); });
    const kGrid = (K, cls) => H('span', { class: 'ct-kg' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, ...K.flatMap((row) => row.map((v) => {
      const m = Math.max(...K.flat().map(Math.abs)) || 1;
      return H('i', { class: v > 0 ? 'pos' : v < 0 ? 'neg' : '', style: '--m: ' + (Math.abs(v) / m).toFixed(2) });
    })));
    function drawNet() {
      kerRow.replaceChildren(...[...KIDS, 'custom'].map((id) => {
        const on = pref.k1.includes(id);
        const b = H('button', { type: 'button', class: 'ct-ker', 'aria-pressed': String(on), title: X.K[id][1] }, kGrid(id === 'custom' ? pref.custom : KER[id]), H('span', null, X.K[id][0]));
        b.addEventListener('click', () => {
          const from = pref.k1.map((x) => X.K[x][0]).join(', ');
          if (on && pref.k1.length > 1) pref.k1 = pref.k1.filter((x) => x !== id);
          else if (!on) {
            if (pref.k1.length >= 6) return void (imgMsg.textContent = X.maxK);
            pref.k1 = pref.k1.concat(id);
          } else return;
          setChange('k1', from, pref.k1.map((x) => X.K[x][0]).join(', '));
          save();
          drawNet();
          compute();
        });
        return b;
      }));
      custBox.hidden = !pref.k1.includes('custom');
      custBox.replaceChildren(H('span', { class: 'ct-lbl' }, X.custom), H('div', { class: 'ct-cgrid' }, ...pref.custom.flatMap((row, u) => row.map((v, w) => {
        const inp = H('input', { type: 'text', inputmode: 'decimal', value: fmt(v, lang, 3), 'aria-label': X.custom + ' ' + (u + 1) + ',' + (w + 1) });
        inp.addEventListener('change', () => {
          const raw = String(inp.value).trim().replace(',', '.').replace('−', '-');
          const x = Number(raw);
          if (!raw || !Number.isFinite(x) || Math.abs(x) > 100) {
            inp.value = fmt(pref.custom[u][w], lang, 3);
            return;
          }
          const from = fmt(pref.custom[u][w], lang, 3);
          pref.custom[u][w] = x;
          setChange('custom', from, fmt(x, lang, 3));
          save();
          drawNet();
          compute();
        });
        return inp;
      }))));
      k2Row.replaceChildren(...L2IDS.map((id) => {
        const ok = l2ok(id, pref.k1);
        const on = ok && pref.k2.includes(id);
        const b = H('button', { type: 'button', class: 'ct-ker', 'aria-pressed': String(on), disabled: ok ? null : true, title: X.K2[id][1] + (ok ? '' : ' (' + X.needVH + ')') }, H('span', null, X.K2[id][0]));
        b.addEventListener('click', () => {
          const from = pref.k2.filter((x) => l2ok(x, pref.k1)).map((x) => X.K2[x][0]).join(', ');
          if (on) pref.k2 = pref.k2.filter((x) => x !== id);
          else pref.k2 = pref.k2.concat(id);
          setChange('k2', from || X.none, pref.k2.filter((x) => l2ok(x, pref.k1)).map((x) => X.K2[x][0]).join(', ') || X.K2.all[0]);
          save();
          drawNet();
          compute();
        });
        return b;
      }));
      const tk = pref.src === 'task';
      srcSeg.redraw([['classic', X.classic], ['task', X.task, !task]]);
      taskNote.hidden = tk && !!task;
      taskNote.textContent = task ? '' : X.taskOff;
      [l1Box, l2Lbl].forEach((el) => { el.hidden = tk; });
      l2Box.hidden = tk || !pref.l2;
    }
    const l1Box = H('div', { class: 'ct-l1' }, H('h4', null, X.l1), H('div', { class: 'ct-lbl' }, X.kernels), kerRow, custBox, H('div', { class: 'ct-row' }, s1Seg, p1Seg), a1Seg, pl1Seg);
    const l2Lbl = H('label', { class: 'ct-check' }, l2Chk, X.on2);
    const l2Inner = H('div', null, H('div', { class: 'ct-lbl' }, X.kernels), k2Row, a2Seg, pl2Seg);
    l2Box.append(H('h4', null, X.l2), l2Inner);
    const taskInfo = H('p', { class: 'ct-tinfo' });
    netBox.append(H('h3', null, X.net), srcSeg, taskNote, taskInfo, l1Box, l2Lbl, l2Box, H('div', { class: 'ct-row ct-view' }, palSeg, scSeg, bigSeg));

    /* ---------- проход, карты, разбор */
    const chgBox = H('div', { class: 'ct-chg', role: 'status', 'aria-live': 'polite', hidden: true });
    const flow = H('div', { class: 'ct-flow' });
    const inspBody = H('div', { class: 'ct-ib' });
    const inspClose = H('button', { type: 'button', class: 'icon-btn ct-iclose', 'aria-label': X.insp.close, title: X.insp.close }, MC.ui.icon('close'));
    const insp = H('aside', { class: 'ct-insp', 'aria-label': X.insp.h }, H('div', { class: 'ct-ih' }, H('strong', null, X.insp.h), inspClose), inspBody);
    inspClose.addEventListener('click', () => { pinned = null; showCell(null); });
    const sumBox = H('div', { class: 'ct-sum' });
    const tpBox = H('div', { class: 'ct-tp' });
    const errBox = H('p', { class: 'ct-err', hidden: true }, X.small);
    const legend = H('p', { class: 'ct-legend' });
    const hintN = H('p', { class: 'ct-hint' }, X.insp.hint);
    const stripBox = H('div', { class: 'ct-strip' });
    const expBox = H('section', { class: 'ct-exp', 'aria-label': X.exp.h });
    const box = H('div', { class: 'ct' + (pref.big ? ' big' : '') },
      H('div', { class: 'ct-top' }, imgBox, netBox),
      chgBox,
      H('div', { class: 'ct-main' }, H('div', { class: 'ct-flowc' }, stripBox, legend, hintN, errBox, flow, sumBox, tpBox, expBox), insp));
    host.replaceChildren(box);

    function readColors() {
      const cs = root.getComputedStyle(doc.documentElement);
      const cx = H('canvas').getContext('2d');
      const rgb = (name, fb) => {
        cx.fillStyle = fb;
        cx.fillStyle = cs.getPropertyValue(name).trim() || fb;
        const s = cx.fillStyle;
        if (s[0] === '#') return [1, 3, 5].map((n) => parseInt(s.slice(n, n + 2), 16));
        return (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
      };
      return { bg: rgb('--bg', '#ffffff'), pos: rgb('--accent', '#3E6AE1'), neg: rgb('--warm', '#C8611E'), fg: rgb('--fg', '#111111') };
    }
    /** Карта в canvas: изображение — как есть; признак — знак (синий/оранжевый на фоне) или яркость. upto — сколько клеток показать. */
    function paintTile(t, upto) {
      const T = t.T;
      const cv = t.cv;
      if (cv.width !== T.W) cv.width = T.W;
      if (cv.height !== T.H) cv.height = T.H;
      const cx = cv.getContext('2d');
      const im = cx.createImageData(T.W, T.H);
      const n = T.H * T.W;
      const D = im.data;
      const lim = upto == null ? n : upto;
      const col = colors || (colors = readColors());
      for (let k = 0; k < n; k++) {
        const o = k * 4;
        D[o + 3] = 255;
        if (k >= lim) {
          D[o] = col.bg[0];
          D[o + 1] = col.bg[1];
          D[o + 2] = col.bg[2];
          continue;
        }
        if (t.mode === 'rgb') {
          for (let c = 0; c < 3; c++) D[o + c] = Math.round(255 * Math.max(0, Math.min(1, T.d[c * n + k])));
          continue;
        }
        const v = T.d[t.c * n + k];
        if (t.mode === 'image') {
          const g = Math.round(255 * Math.max(0, Math.min(1, v)));
          D[o] = D[o + 1] = D[o + 2] = g;
          continue;
        }
        const m = t.m || 1;
        if (pref.pal === 'gray') {
          const g = Math.round(255 * Math.max(0, Math.min(1, t.signed ? (v / m + 1) / 2 : v / m)));
          D[o] = D[o + 1] = D[o + 2] = g;
        } else {
          const a = Math.max(-1, Math.min(1, v / m));
          const tc = a >= 0 ? col.pos : col.neg;
          const w = Math.abs(a);
          for (let c = 0; c < 3; c++) D[o + c] = Math.round(col.bg[c] + (tc[c] - col.bg[c]) * w);
        }
      }
      cx.putImageData(im, 0, 0);
    }
    function scaleFor(S, c) {
      if (pref.scale === 'layer') return S.st.all.amax || 1;
      return S.st.per[c].amax || 1;
    }
    function paintAll() {
      colors = readColors();
      tiles.forEach((t) => {
        const S = R.stages[t.idx];
        t.m = t.mode === 'map' ? scaleFor(S, t.c) : 1;
        t.signed = S.st.all.min < -1e-12;
        paintTile(t);
      });
      legend.textContent = pref.pal === 'gray' ? X.legGray : X.legSign;
    }

    function stageTitle(S) {
      if (S.kind === 'input') return X.stage.input;
      if (S.kind === 'conv') return X.stage.conv(S.layer);
      if (S.kind === 'act') return X.stage.act(X.ACT[S.fn]);
      if (S.kind === 'pool') return X.stage.pool(S.type);
      return X.stage.gap;
    }
    const opLabel = (S) => (S.kind === 'conv' ? X.op.conv(S.k, S.s, S.p) : S.kind === 'act' ? X.ACT[S.fn] : S.kind === 'pool' ? X.op.pool(S.type) : X.op.gap);
    function badges(S) {
      const out = [];
      if (S.T) out.push([X.badge.shape, shapeOf(S.T)]);
      if (S.kind === 'conv') {
        out.push([X.badge.params, int(S.params, lang)]);
        out.push([X.badge.mults, int(S.mults, lang)]);
      }
      if (S.kind !== 'input' && S.kind !== 'gap') out.push([X.badge.rf, Math.min(S.rf, R.stages[0].T.H) + '×' + Math.min(S.rf, R.stages[0].T.W)]);
      return H('div', { class: 'ct-badges' }, ...out.map(([a, b]) => H('span', { class: 'ct-badge' }, H('b', null, b), ' ' + a)));
    }
    function tileOf(S, idx, c, mode, label, sub, kern) {
      const cv = H('canvas', { class: 'ct-cv', role: 'img', 'aria-label': label });
      const bx = H('div', { class: 'ct-bx', hidden: true });
      const cell = H('div', { class: 'ct-cell', hidden: true });
      const wrap = H('div', { class: 'ct-cvw', tabindex: '0', style: { aspectRatio: S.T.W + ' / ' + S.T.H } }, cv, bx, cell);
      const t = { idx, c: mode === 'rgb' ? 0 : c, T: S.T, cv, bx, cell, wrap, mode, m: 1 };
      tiles.push(t);
      const pick = (e) => {
        const r = cv.getBoundingClientRect();
        const j = Math.max(0, Math.min(S.T.W - 1, Math.floor(((e.clientX - r.left) / r.width) * S.T.W)));
        const i = Math.max(0, Math.min(S.T.H - 1, Math.floor(((e.clientY - r.top) / r.height) * S.T.H)));
        return { idx, c: t.c, i, j };
      };
      wrap.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || pinned || anim) return;
        showCell(pick(e));
      });
      wrap.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pinned && !anim) showCell(null); });
      wrap.addEventListener('click', (e) => {
        const q = pick(e);
        if (pinned && pinned.idx === q.idx && pinned.c === q.c && pinned.i === q.i && pinned.j === q.j) {
          pinned = null;
          showCell(null);
          return;
        }
        pinned = q;
        showCell(q);
      });
      wrap.addEventListener('keydown', (e) => {
        const cur = pinned && pinned.idx === idx && pinned.c === t.c ? pinned : { idx, c: t.c, i: 0, j: 0 };
        const mv = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
        if (mv) {
          e.preventDefault();
          pinned = { idx, c: t.c, i: Math.max(0, Math.min(S.T.H - 1, cur.i + mv[0])), j: Math.max(0, Math.min(S.T.W - 1, cur.j + mv[1])) };
          showCell(pinned);
        } else if (e.key === 'Escape') {
          pinned = null;
          showCell(null);
        }
      });
      const range = mode === 'rgb' ? '' : X.range(f(S.st.per[c].min), f(S.st.per[c].max));
      return H('figure', { class: 'ct-tile' + (mode === 'rgb' ? ' rgb' : '') }, wrap,
        H('figcaption', null, H('span', { class: 'ct-tt' }, kern || null, H('span', { class: 'ct-tn' }, label)), sub ? H('span', { class: 'ct-tr' }, sub) : null, range ? H('span', { class: 'ct-tr' }, range) : null));
    }

    function render() {
      tiles.length = 0;
      stopAnim(true);
      flow.replaceChildren();
      errBox.hidden = !R.error;
      const chN = X.chN[R.stages[0].T.C === 3 ? 'rgb' : R.stages[0].T.C === 2 ? 'rg' : 'gray'];
      const later = [];
      R.stages.forEach((S, idx) => {
        if (idx > 0) flow.append(H('div', { class: 'ct-op', 'aria-hidden': 'true' }, H('span', null, opLabel(S))));
        const el = H('section', { class: 'ct-stage k-' + S.kind, 'data-i': String(idx) });
        const head = H('div', { class: 'ct-sh' }, H('h4', null, (idx + 1) + '. ' + stageTitle(S)), badges(S));
        el.append(head);
        if (S.kind === 'conv') {
          const pb = btn(X.anim.play, { small: true, icon: 'play', onclick: () => startAnim(idx) });
          pb.classList.add('ct-play');
          head.append(pb);
        }
        if (S.kind === 'gap') {
          const mx = Math.max(...S.vals.map(Math.abs)) || 1;
          const list = H('div', { class: 'ct-gap', role: 'list', 'aria-label': X.gapH });
          S.vals.forEach((v, c) => {
            const row = H('button', { type: 'button', class: 'ct-grow', role: 'listitem' },
              H('span', { class: 'ct-gn' }, S.names[c]),
              H('span', { class: 'ct-gb' }, H('i', { class: v < 0 ? 'neg' : '', style: { width: ((100 * Math.abs(v)) / mx).toFixed(1) + '%' } })),
              H('span', { class: 'ct-gv' }, f(v, Math.abs(v) < 1 ? 3 : 2)));
            row.addEventListener('click', () => {
              const P = R.stages[S.from];
              const [i, j] = P.st.per[c].argmax;
              pinned = { idx: S.from, c, i, j };
              showCell(pinned);
            });
            list.append(row);
          });
          el.append(H('p', { class: 'ct-lbl' }, X.gapH), list, H('p', { class: 'ct-muted' }, X.where));
        } else {
          const maps = H('div', { class: 'ct-maps' });
          if (S.kind === 'input') {
            if (S.T.C === 3) maps.append(tileOf(S, idx, 0, 'rgb', X.colorT));
            for (let c = 0; c < S.T.C; c++) maps.append(tileOf(S, idx, c, 'image', chN[c] || X.chan(c + 1)));
          } else {
            for (let c = 0; c < S.T.C; c++) {
              const kern = S.kind === 'conv' ? H('span', { class: 'ct-kgs', title: S.looks ? S.looks[c] : null }, ...S.K[c].slice(0, 6).map((K) => kGrid(K, 'sm'))) : null;
              maps.append(tileOf(S, idx, c, 'map', S.names[c], null, kern));
            }
          }
          el.append(maps);
        }
        const ex = explain(R, idx, lang, { inv: pref.invert });
        if (ex) el.append(H('p', { class: 'ct-note' }, ex));
        if (S.kind === 'conv' && S.looks) {
          el.append(H('details', { class: 'ct-looks' }, H('summary', null, X.looks), H('ul', null, ...S.names.map((nm, c) => H('li', null, H('strong', null, nm + ': '), S.looks[c])))));
        }
        if (S.kind === 'conv') el.append(topBlock(idx, X.top.h, 'c' + S.layer, later));
        if (S.kind === 'gap') {
          el.append(H('p', { class: 'ct-note' }, rfText(R, lang)));
          el.append(topBlock(S.from, X.top.hG, 'gap', later, true));
        }
        flow.append(el);
      });
      renderStrip();
      paintAll();
      later.forEach((fn) => fn());
      renderSummary();
      renderTask();
      renderExp();
      if (pinned && validCell(pinned)) showCell(pinned);
      else {
        pinned = null;
        showCell(null);
      }
    }
    const validCell = (q) => {
      const S = R.stages[q.idx];
      return S && S.T && q.c < S.T.C && q.i < S.T.H && q.j < S.T.W;
    };
    function renderSummary() {
      const rows = R.stages.filter((S) => S.kind === 'conv' || S.kind === 'pool' || S.kind === 'input');
      const RF = (S) => Math.min(S.rf, R.stages[0].T.H) + '×' + Math.min(S.rf, R.stages[0].T.W);
      const two = R.stages.filter((S) => S.kind === 'conv').length > 1;
      sumBox.replaceChildren(
        H('h4', null, X.sum.h),
        H('div', { class: 'table-wrap' }, H('table', { class: 'data ct-table' },
          H('thead', null, H('tr', null, ...[X.sum.layer, X.sum.out, X.sum.params, X.sum.rf, X.sum.mults].map((t) => H('th', null, t)))),
          H('tbody', null, ...rows.map((S) => H('tr', null, H('td', null, stageTitle(S) + (two && S.kind === 'pool' ? ', ' + X['l' + S.layer].toLowerCase() : '')), H('td', null, shapeOf(S.T)), H('td', null, S.params ? int(S.params, lang) : '—'), H('td', null, RF(S)), H('td', null, S.mults ? int(S.mults, lang) : '—'))),
            H('tr', { class: 'tot' }, H('td', null, X.sum.total), H('td', null, ''), H('td', null, int(R.params, lang)), H('td', null, ''), H('td', null, int(R.mults, lang)))))));
    }
    function numGrid(m, cls) {
      const mx = Math.max(1e-9, ...m.flat().map(Math.abs));
      return H('div', { class: 'ct-ng' + (cls ? ' ' + cls : ''), style: { gridTemplateColumns: 'repeat(' + m[0].length + ', auto)' } },
        ...m.flat().map((v) => H('span', { class: v > 0 ? 'pos' : v < 0 ? 'neg' : '', style: '--m: ' + (Math.abs(v) / mx).toFixed(2) }, f(v))));
    }
    function renderTask() {
      tpBox.replaceChildren();
      if (pref.src !== 'task' || !task || R.error) return;
      const P = taskPass(task, image(), pref.invert);
      if (!P) return;
      const s = P.s;
      const d = P.d;
      const col = (title, grids) => H('div', { class: 'ct-tpc' }, H('div', { class: 'ct-lbl' }, title), ...grids);
      const cols = [
        col(X.tp.x, s.x.map((m) => numGrid(m))),
        col(X.tp.z, P.fw.z.map((m) => numGrid(m))),
        col(X.tp.a, P.fw.a.map((m) => numGrid(m))),
      ];
      if (d.pool) cols.push(col(X.tp.p, P.fw.P.map((m) => numGrid(m))));
      cols.push(col(X.tp.h, [numGrid([P.fw.h])]));
      cols.push(col(X.tp.yh, [numGrid([P.fw.yh])]));
      tpBox.append(H('h4', null, X.tp.head(d.H, d.Wd)),
        H('p', { class: 'ct-muted' }, X.tp.note({ n: d.C * d.H * d.Wd, lo: f(P.lo), hi: f(P.hi) })),
        H('div', { class: 'ct-tpr' }, ...cols.flatMap((c, n) => (n ? [H('span', { class: 'ct-tpa', 'aria-hidden': 'true' }, '→'), c] : [c]))));
    }

    /* ---------- лента прохода: первая карта каждой стадии */
    function miniTile(S, idx, mode) {
      const cv = H('canvas', { class: 'ct-cv' });
      const bx = H('div', { class: 'ct-bx', hidden: true });
      const cell = H('div', { class: 'ct-cell', hidden: true });
      const wrap = H('span', { class: 'ct-cvw ct-mini', style: { aspectRatio: S.T.W + ' / ' + S.T.H } }, cv, bx, cell);
      tiles.push({ idx, c: 0, T: S.T, cv, bx, cell, wrap, mode, m: 1, mini: true });
      return wrap;
    }
    function renderStrip() {
      stripBox.replaceChildren();
      if (!R) return;
      const items = [];
      R.stages.forEach((S, idx) => {
        let pic;
        if (S.kind === 'gap') {
          const mx = Math.max(...S.vals.map(Math.abs)) || 1;
          pic = H('span', { class: 'ct-sgap' }, ...S.vals.map((v) => H('i', { class: v < 0 ? 'neg' : '', style: 'height: ' + Math.max(6, (100 * Math.abs(v)) / mx).toFixed(0) + '%' })));
        } else pic = miniTile(S, idx, S.kind === 'input' ? (S.T.C === 3 ? 'rgb' : 'image') : 'map');
        const sub = S.kind === 'gap' ? X.strip.nums(S.vals.length) : shapeOf(S.T);
        const nm = stageTitle(S);
        const b = H('button', { type: 'button', class: 'ct-si', title: nm + (S.names && S.kind !== 'gap' ? ' · ' + S.names[0] : '') },
          pic, H('span', { class: 'ct-sn' }, (idx + 1) + '. ' + nm), H('span', { class: 'ct-ss' }, sub));
        b.addEventListener('click', () => {
          const el = flow.querySelector('.ct-stage[data-i="' + idx + '"]');
          if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        });
        if (idx) items.push(H('span', { class: 'ct-sa', 'aria-hidden': 'true' }, '→'));
        items.push(b);
      });
      stripBox.append(H('div', { class: 'ct-sh2' }, H('strong', null, X.strip.h), H('span', { class: 'ct-muted' }, X.strip.note)), H('div', { class: 'ct-srow' }, ...items));
    }

    /* ---------- где отклик сильнее всего: участки входа под лучшими клетками карты */
    function topBlock(idx, title, key, later, defOpen) {
      const S = R.stages[idx];
      const d = H('details', { class: 'ct-top5' }, H('summary', null, title));
      let done = false;
      const fill = () => {
        if (done) return;
        done = true;
        const X0 = R.stages[0].T;
        const src = tiles.find((t) => t.idx === 0 && !t.mini && t.mode === 'rgb') || tiles.find((t) => t.idx === 0 && !t.mini);
        const sep = Math.max(2, Math.round(Math.min(S.T.H, S.T.W) / 8));
        const rows = [];
        for (let c = 0; c < S.T.C; c++) {
          const top = topCells(S.T, c, 5, sep);
          const crops = top.map((q) => {
            const raw = regionBack(R, idx, q.i, q.i, q.j, q.j)[0].raw;
            const hh0 = raw[1] - raw[0] + 1;
            const ww0 = raw[3] - raw[2] + 1;
            const m = Math.max(2, Math.round(Math.max(hh0, ww0) / 2));
            const r0 = raw[0] - m;
            const q0 = raw[2] - m;
            const hh = hh0 + 2 * m;
            const ww = ww0 + 2 * m;
            const cv = H('canvas', { class: 'ct-cv', width: ww, height: hh });
            const sx = Math.max(0, q0);
            const sy = Math.max(0, r0);
            const ex = Math.min(X0.W, q0 + ww);
            const ey = Math.min(X0.H, r0 + hh);
            if (src && ex > sx && ey > sy) cv.getContext('2d').drawImage(src.cv, sx, sy, ex - sx, ey - sy, sx - q0, sy - r0, ex - sx, ey - sy);
            const bx = H('div', { class: 'ct-bx' });
            bx.style.left = ((100 * m) / ww).toFixed(2) + '%';
            bx.style.top = ((100 * m) / hh).toFixed(2) + '%';
            bx.style.width = ((100 * ww0) / ww).toFixed(2) + '%';
            bx.style.height = ((100 * hh0) / hh).toFixed(2) + '%';
            const b = H('button', { type: 'button', class: 'ct-crop', title: X.insp.cell(q.i + 1, q.j + 1) + ' = ' + f(q.v, 3) },
              H('span', { class: 'ct-cvw' }, cv, bx), H('span', { class: 'ct-cvv' }, f(q.v)));
            b.addEventListener('click', () => {
              pinned = { idx, c, i: q.i, j: q.j };
              showCell(pinned);
            });
            return b;
          });
          rows.push(H('div', { class: 'ct-trow' }, H('span', { class: 'ct-tn' }, S.names[c]), H('div', { class: 'ct-crops' }, ...(crops.length ? crops : [H('span', { class: 'ct-muted' }, X.top.none)]))));
        }
        d.append(H('p', { class: 'ct-muted' }, X.top.note), ...rows);
      };
      d.addEventListener('toggle', () => {
        if (d.open) {
          openTops.add(key);
          fill();
        } else openTops.delete(key);
      });
      if (openTops.has(key) || (defOpen && !openTops.has('-' + key))) {
        d.open = true;
        later.push(fill);
      }
      if (defOpen) d.addEventListener('toggle', () => { if (!d.open) openTops.add('-' + key); else openTops.delete('-' + key); });
      return d;
    }

    /* ---------- опыты: одно свойство меняется, остальное — как в сети */
    const xtiles = [];
    let expNote = null;
    const SHARED = { s: 1, p: 1, act: 1, pool: 1, size: 1, noise: 1 };
    function renderExp() {
      xtiles.length = 0;
      if (!R || R.error || !lastSpec) {
        expBox.hidden = true;
        return;
      }
      expBox.hidden = false;
      const L = lastSpec.layers[0];
      if (pref.expK >= L.K.length) pref.expK = 0;
      const B = expBase(lastSpec, image(), { size: pref.size, inv: pref.invert, f: pref.expK, rf: Math.min(R.rf, R.stages[0].T.H) });
      const E = experiment(pref.exp, B, lang, { d: pref.expD, sigma: pref.expN });
      const re = () => {
        save();
        renderExp();
      };
      const tabs = seg(X.exp.which, EXP_IDS.map((id) => [id, X.exp.tabs[id]]), () => pref.exp, (v) => { pref.exp = v; re(); }, 'ct-xtabs');
      const opts = [];
      if (pref.exp !== 'ker' && L.K.length > 1) opts.push(seg(X.exp.kOf, L.names.map((nm, n) => [n, nm]), () => pref.expK, (v) => { pref.expK = v; re(); }));
      if (pref.exp === 'shift') opts.push(seg(X.exp.shiftBy, [1, 2, 4].map((d) => [d, X.exp.px(d)]), () => pref.expD, (v) => { pref.expD = v; re(); }));
      if (pref.exp === 'noise') opts.push(seg(X.exp.noiseBy, [0.05, 0.1, 0.2].map((v) => [v, fmt(v, lang)]), () => pref.expN, (v) => { pref.expN = v; re(); }));
      const grid = H('div', { class: 'ct-xg' });
      E.tiles.forEach((t) => {
        const cv = H('canvas', { class: 'ct-cv', role: 'img', 'aria-label': t.label });
        const wrap = H('div', { class: 'ct-cvw', style: { aspectRatio: t.T.W + ' / ' + t.T.H } }, cv);
        xtiles.push({ T: t.T, c: t.c, cv, mode: t.kind, m: 1, signed: false });
        let act = null;
        if (t.apply && !t.now) {
          const full = t.apply.key === 'k1' && pref.k1.length >= 6;
          act = btn(X.exp.take, { small: true, onclick: () => applyExp(t.apply) });
          act.classList.add('ct-take');
          if (full) {
            act.disabled = true;
            act.title = X.exp.full;
          }
        }
        grid.append(H('figure', { class: 'ct-xt' + (t.now ? ' now' : '') }, wrap,
          H('figcaption', null,
            H('span', { class: 'ct-tt' }, t.kern ? kGrid(t.kern, 'sm') : null, H('span', { class: 'ct-tn' }, t.label)),
            t.now ? H('span', { class: 'ct-now' }, X.exp.now) : null,
            t.plot ? actPlot(t.plot) : null,
            H('dl', { class: 'ct-facts' }, ...t.facts.flatMap(([a, b]) => [H('dt', null, a), H('dd', null, b)])),
            act)));
      });
      const parts = [H('h3', null, X.exp.h), H('p', { class: 'ct-muted ct-xintro' }, X.exp.intro), tabs];
      if (opts.length) parts.push(H('div', { class: 'ct-row' }, ...opts));
      if (expNote) parts.push(H('p', { class: 'ct-chg ct-xmsg', role: 'status' }, H('strong', null, X.chg + ': '), expNote.join(' ')));
      expNote = null;
      if (E.error) parts.push(H('p', { class: 'ct-err' }, X.small));
      parts.push(grid);
      if (E.bars) {
        const mx = Math.max(1, ...E.bars.map((b) => b.v));
        parts.push(H('p', { class: 'ct-lbl ct-xbh' }, X.exp.barsH), H('div', { class: 'ct-gap ct-xbars' }, ...E.bars.map((b) => H('div', { class: 'ct-grow' },
          H('span', { class: 'ct-gn' }, b.name), H('span', { class: 'ct-gb' }, H('i', { style: { width: ((100 * b.v) / mx).toFixed(1) + '%' } })), H('span', { class: 'ct-gv' }, pct(b.v, lang))))));
      }
      if (E.text) parts.push(H('p', { class: 'ct-note' }, E.text));
      if (E.note) parts.push(H('p', { class: 'ct-muted' }, E.note));
      expBox.replaceChildren(...parts);
      paintExp();
    }
    function paintExp() {
      if (!xtiles.length) return;
      const shared = SHARED[pref.exp] ? Math.max(1e-12, ...xtiles.filter((t) => t.mode === 'map').map((t) => amaxT(t.T))) : 0;
      xtiles.forEach((t) => {
        t.m = t.mode === 'map' ? shared || amaxT(t.T) || 1 : 1;
        t.signed = Math.min(...t.T.d) < -1e-12;
        paintTile(t);
      });
    }
    /** «Взять в сеть»: вариант опыта — в настройки первого слоя (или размер входа). */
    function applyExp(a) {
      expMsg = true;
      if (a.key === 'k1') {
        if (pref.k1.includes(a.v) || pref.k1.length >= 6) return;
        const from = pref.k1.map((x) => X.K[x][0]).join(', ');
        pref.k1 = pref.k1.concat(a.v);
        setChange('k1', from, pref.k1.map((x) => X.K[x][0]).join(', '));
        save();
        drawNet();
        compute();
        return;
      }
      const map = { s1: [s1Seg, String], p1: [p1Seg, String], act1: [a1Seg, (v) => X.ACT[v]], pool1: [pl1Seg, poolLbl], size: [sizeSeg, (n) => n + '×' + n] }[a.key];
      if (!map) return;
      prop(a.key, map[1], a.v);
      map[0].redraw();
    }
    /** Маленький график φ(z): полоса — диапазон откликов этой карты до активации. */
    function actPlot(o) {
      const NS = 'http://www.w3.org/2000/svg';
      const el = (tag, at) => {
        const e = doc.createElementNS(NS, tag);
        Object.keys(at).forEach((k) => e.setAttribute(k, at[k]));
        return e;
      };
      const W = 150;
      const Hh = 64;
      const zr = Math.max(2, Math.ceil(Math.max(Math.abs(o.lo), Math.abs(o.hi))));
      const fn = ACTF[o.fn] || ACTF.id;
      const yr = o.fn === 'sig' || o.fn === 'tanh' ? 1.15 : zr * 1.05;
      const x = (z) => 6 + ((z + zr) / (2 * zr)) * (W - 12);
      const y = (v) => Hh / 2 - (v / yr) * (Hh / 2 - 4);
      const svg = el('svg', { class: 'ct-plot', viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, role: 'img', 'aria-label': 'φ(z)' });
      svg.append(el('rect', { class: 'ct-pl-band', x: x(o.lo).toFixed(1), y: 2, width: Math.max(1, x(o.hi) - x(o.lo)).toFixed(1), height: Hh - 4 }));
      svg.append(el('line', { class: 'ct-pl-ax', x1: 4, x2: W - 4, y1: y(0), y2: y(0) }));
      svg.append(el('line', { class: 'ct-pl-ax', x1: x(0), x2: x(0), y1: 2, y2: Hh - 2 }));
      if (o.fn === 'sig') svg.append(el('line', { class: 'ct-pl-ax dash', x1: 4, x2: W - 4, y1: y(1), y2: y(1) }));
      if (o.fn === 'tanh') [1, -1].forEach((v) => svg.append(el('line', { class: 'ct-pl-ax dash', x1: 4, x2: W - 4, y1: y(v), y2: y(v) })));
      let dd = '';
      for (let k = 0; k <= 60; k++) {
        const z = -zr + (2 * zr * k) / 60;
        dd += (k ? 'L' : 'M') + x(z).toFixed(1) + ' ' + y(fn(z)).toFixed(1);
      }
      svg.append(el('path', { class: 'ct-pl-fn', d: dd }));
      return svg;
    }

    /** Пример для панели разбора, пока ни одна клетка не выбрана: самая сильная клетка первой свёртки. */
    function exampleCell() {
      if (!R) return null;
      const k = R.stages.findIndex((S) => S.kind === 'conv');
      if (k < 0) return null;
      const S = R.stages[k];
      let c = 0;
      S.st.per.forEach((x, n) => { if (x.max > S.st.per[c].max) c = n; });
      const [i, j] = S.st.per[c].argmax;
      return { q: { idx: k, c, i, j }, name: S.names[c] };
    }

    /* ---------- разбор клетки и поле зрения */
    function setBox(t, rc, cellOnly) {
      const T = t.T;
      if (!rc) {
        t.bx.hidden = true;
        t.cell.hidden = true;
        return;
      }
      const el = cellOnly ? t.cell : t.bx;
      (cellOnly ? t.bx : t.cell).hidden = true;
      el.hidden = false;
      el.style.left = ((100 * rc.q0) / T.W).toFixed(3) + '%';
      el.style.top = ((100 * rc.r0) / T.H).toFixed(3) + '%';
      el.style.width = ((100 * (rc.q1 - rc.q0 + 1)) / T.W).toFixed(3) + '%';
      el.style.height = ((100 * (rc.r1 - rc.r0 + 1)) / T.H).toFixed(3) + '%';
    }
    function showCell(q) {
      tiles.forEach((t) => setBox(t, null));
      flow.querySelectorAll('.ct-stage.on').forEach((e) => e.classList.remove('on'));
      insp.classList.toggle('pinned', !!pinned);
      insp.classList.toggle('has', !!q);
      if (!q || !R || !validCell(q)) {
        const ex = R && !R.error ? exampleCell() : null;
        if (ex) inspBody.replaceChildren(H('p', { class: 'ct-muted ct-exi' }, X.exI(ex.name)), ...cellView(ex.q, regionBack(R, ex.q.idx, ex.q.i, ex.q.i, ex.q.j, ex.q.j)));
        else inspBody.replaceChildren(H('p', { class: 'ct-muted' }, X.insp.hint));
        return;
      }
      const rects = regionBack(R, q.idx, q.i, q.i, q.j, q.j);
      tiles.forEach((t) => {
        if (t.idx === q.idx) setBox(t, t.c === q.c && (t.mode !== 'rgb' || q.idx === 0) ? rects[t.idx] : null, true);
        else if (t.idx < q.idx && rects[t.idx]) setBox(t, rects[t.idx]);
      });
      const st = flow.querySelector('.ct-stage[data-i="' + q.idx + '"]');
      if (st) st.classList.add('on');
      inspBody.replaceChildren(...cellView(q, rects));
    }
    /** Срез c окна клетки: окно ⊙ ядро = произведения; label — подпись среза, sum — его сумма под ним. */
    function convTrip(st, c, compact, label, sum) {
      const wg = H('div', { class: 'ct-ng', style: { gridTemplateColumns: 'repeat(' + st.win[c].length + ', auto)' } }, ...st.win[c].flat().map((x) => H('span', { class: x.pad ? 'pad' : '' }, f(x.v))));
      return H('div', { class: 'ct-trip' + (compact ? ' compact' : '') },
        label ? H('div', { class: 'ct-lbl' }, label) : null,
        H('div', { class: 'ct-tri' },
          H('div', null, H('div', { class: 'ct-lbl' }, X.insp.win), wg),
          H('span', { class: 'ct-x' }, '⊙'),
          H('div', null, H('div', { class: 'ct-lbl' }, X.insp.ker), numGrid(st.K[c])),
          H('div', { class: 'ct-eqg' }, H('span', { class: 'ct-x' }, '='), H('div', null, H('div', { class: 'ct-lbl' }, X.insp.prod), numGrid(st.prod[c])))),
        sum ? H('p', { class: 'ct-muted' }, 'Σ = ' + f(st.sums[c], 3)) : null);
    }
    function cellView(q, rects) {
      const S = R.stages[q.idx];
      const parts = [];
      const name = S.kind === 'input' ? X.chN[S.T.C === 3 ? 'rgb' : S.T.C === 2 ? 'rg' : 'gray'][q.c] : S.names[q.c];
      parts.push(H('p', { class: 'ct-iq' }, H('strong', null, stageTitle(S)), ' · ' + name + ' · ' + X.insp.cell(q.i + 1, q.j + 1), H('span', { class: 'ct-iv' }, ' = ' + f(at(S.T, q.c, q.i, q.j), 3))));
      const chain = cellChain(R, q.idx, q.c, q.i, q.j);
      chain.forEach((st) => {
        if (st.kind === 'input') {
          parts.push(H('p', null, X.insp.pix + ': ' + (st.all.length > 1 ? st.all.map((v, c) => X.chN.rgb[c] + ' = ' + f(v, 3)).join(', ') : f(st.v, 3))));
        } else if (st.kind === 'pool') {
          const g = H('div', { class: 'ct-ng ct-pw', style: { gridTemplateColumns: 'repeat(2, auto)' } }, ...st.cells.map((x, n) => H('span', { class: n === st.pick ? 'pick' : '' }, f(x.v))));
          parts.push(H('div', { class: 'ct-is' }, H('div', { class: 'ct-lbl' }, X.insp.poolWin), g, H('p', null, (st.type === 'max' ? X.insp.pick : X.insp.mean) + ' = ' + f(st.v, 3))));
        } else if (st.kind === 'act') {
          const nm = { relu: 'ReLU(z) = max(0; z)', sig: 'σ(z) = 1 / (1 + e^(−z))', tanh: 'tanh(z)' }[st.fn] || st.fn;
          parts.push(H('div', { class: 'ct-is' }, H('p', null, nm.replace('max(0; z)', lang === 'en' ? 'max(0, z)' : 'max(0; z)') + ': z = ' + f(st.z, 3) + ' → ' + f(st.a, 3))));
        } else if (st.kind === 'conv') {
          const C = st.win.length;
          const blocks = [];
          const small = C <= 6;
          const chNames = st.inNames || X.chN[C === 3 ? 'rgb' : C === 2 ? 'rg' : 'gray'];
          for (let c = 0; c < C && small; c++) blocks.push(convTrip(st, c, C > 2, C > 1 ? X.insp.perCh(c + 1) + (chNames && chNames[c] ? ' · ' + chNames[c] : '') : null, C > 1));
          if (!small) blocks.push(H('p', null, X.insp.chSum + ': ' + st.sums.map((v) => f(v)).join(' + ')));
          const anyPad = st.win.some((w) => w.some((r) => r.some((x) => x.pad)));
          parts.push(H('div', { class: 'ct-is' }, ...blocks,
            anyPad ? H('p', { class: 'ct-muted' }, X.insp.padZ) : null,
            H('p', { class: 'ct-eqn' }, X.insp.sum + ' ' + f(st.sum, 3) + ' + ' + X.insp.bias + ' ' + f(st.b) + ' = ' + f(st.z, 3))));
        }
      });
      const r0 = rects[0];
      if (r0 && q.idx > 0) parts.push(rfThumb(r0));
      return parts;
    }
    /** Вход с рамкой поля зрения клетки — прямо в разборе, даже когда карты входа не видно. */
    function rfThumb(r0) {
      const X0 = R.stages[0].T;
      const src = tiles.find((t) => t.idx === 0 && t.mode === 'rgb') || tiles.find((t) => t.idx === 0);
      const cv = H('canvas', { class: 'ct-cv', width: X0.W, height: X0.H });
      if (src) cv.getContext('2d').drawImage(src.cv, 0, 0);
      const bx = H('div', { class: 'ct-bx' });
      bx.style.left = ((100 * r0.q0) / X0.W).toFixed(3) + '%';
      bx.style.top = ((100 * r0.r0) / X0.H).toFixed(3) + '%';
      bx.style.width = ((100 * (r0.q1 - r0.q0 + 1)) / X0.W).toFixed(3) + '%';
      bx.style.height = ((100 * (r0.r1 - r0.r0 + 1)) / X0.H).toFixed(3) + '%';
      return H('figure', { class: 'ct-rft' }, H('div', { class: 'ct-cvw', style: { aspectRatio: X0.W + ' / ' + X0.H } }, cv, bx),
        H('figcaption', { class: 'ct-muted' }, X.insp.rf({ r0: r0.r0 + 1, r1: r0.r1 + 1, q0: r0.q0 + 1, q1: r0.q1 + 1, h: r0.r1 - r0.r0 + 1, w: r0.q1 - r0.q0 + 1 })));
    }

    /* ---------- скольжение ядра: вход с окном, расчёт окна, карта клетка за клеткой */
    const animBar = H('div', { class: 'ct-slide', hidden: true, tabindex: '-1' });
    animBar.addEventListener('keydown', (e) => {
      if (!anim || (e.target && e.target.closest && e.target.closest('button, input'))) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        anim.playing = false;
        advance(e.key === 'ArrowRight' ? 1 : -1);
        syncBar();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'Escape') stopAnim();
    });
    function startAnim(idx) {
      if (anim && anim.idx === idx) return togglePlay();
      stopAnim(true);
      const S = R.stages[idx];
      anim = { idx, n: S.T.H * S.T.W, pos: 0, playing: !reduced, speed: 1, last: 0, acc: 0, f: 0, sl: 0 };
      const st = flow.querySelector('.ct-stage[data-i="' + idx + '"]');
      flow.classList.add('animating');
      st.classList.add('anim');
      buildSlide();
      if (!wide()) { pinned = null; showCell(null); insp.classList.remove('has'); }
      animBar.hidden = false;
      st.querySelector('.ct-sh').after(animBar);
      advance(0);
      syncBar();
      if (anim.playing) anim.raf = root.requestAnimationFrame(tick);
    }
    /** Вход стадии с нулевым отступом вокруг: срез sl, (H + 2p) × (W + 2p); снаружи — нули. */
    function padded(P, sl, p) {
      const O = tensor(1, P.H + 2 * p, P.W + 2 * p);
      for (let i = 0; i < P.H; i++) for (let j = 0; j < P.W; j++) O.d[(i + p) * O.W + j + p] = at(P, sl, i, j);
      return O;
    }
    function buildSlide() {
      const S = R.stages[anim.idx];
      const P = R.stages[S.from];
      const playB = btn(X.anim.pause, { small: true, icon: 'pause', onclick: () => togglePlay() });
      const backB = btn(X.sl.back, { small: true, icon: 'prev', onclick: () => { anim.playing = false; advance(-1); syncBar(); } });
      const stepB = btn(X.anim.step, { small: true, icon: 'step', onclick: () => { anim.playing = false; advance(1); syncBar(); } });
      const stopB = btn(X.sl.close, { small: true, icon: 'close', onclick: () => stopAnim() });
      const spd = seg(X.anim.speed, [[0.5, '½×'], [1, '1×'], [2, '2×'], [4, '4×']], () => anim && anim.speed, (v) => { if (anim) anim.speed = v; });
      const inNames = P.kind === 'input' ? X.chN[P.T.C === 3 ? 'rgb' : P.T.C === 2 ? 'rg' : 'gray'] : P.names;
      const fSeg = S.T.C > 1 ? seg(X.sl.filter, S.names.map((nm, c) => [c, nm]), () => anim && anim.f, (v) => { anim.f = v; refreshSlide(); }) : null;
      const sSeg = P.T.C > 1 ? seg(X.sl.slice, inNames.map((nm, c) => [c, nm]), () => anim && anim.sl, (v) => { anim.sl = v; refreshSlide(); }) : null;
      const pos = H('span', { class: 'ct-apos', 'aria-live': 'off' });
      const scrub = H('input', { type: 'range', class: 'ct-scrub', min: '0', max: String(anim.n - 1), value: '0', 'aria-label': X.sl.scrub });
      scrub.addEventListener('input', () => {
        anim.playing = false;
        syncBar();
        advance(Number(scrub.value) - anim.pos);
      });
      const Tp = padded(P.T, 0, S.p);
      const mk = (cls) => {
        const cv = H('canvas', { class: 'ct-cv' });
        const wrap = H('div', { class: 'ct-cvw ' + cls }, cv);
        return { cv, wrap };
      };
      const vin = mk('ct-sl-cin');
      vin.wrap.style.aspectRatio = Tp.W + ' / ' + Tp.H;
      const winBox = H('div', { class: 'ct-sl-win' });
      const imgFrame = H('div', { class: 'ct-sl-img', hidden: !S.p });
      vin.wrap.append(imgFrame, winBox);
      const vout = mk('ct-sl-cout');
      vout.wrap.style.aspectRatio = S.T.W + ' / ' + S.T.H;
      const outCell = H('div', { class: 'ct-cell' });
      vout.wrap.append(outCell);
      const jump = (e, inp) => {
        const r = (inp ? vin : vout).cv.getBoundingClientRect();
        const W = inp ? Tp.W : S.T.W;
        const Hh = inp ? Tp.H : S.T.H;
        let j = Math.floor(((e.clientX - r.left) / r.width) * W);
        let i = Math.floor(((e.clientY - r.top) / r.height) * Hh);
        if (inp) {
          i = Math.floor(i / S.s);
          j = Math.floor(j / S.s);
        }
        i = Math.max(0, Math.min(S.T.H - 1, i));
        j = Math.max(0, Math.min(S.T.W - 1, j));
        anim.playing = false;
        syncBar();
        advance(i * S.T.W + j - anim.pos);
      };
      vin.wrap.addEventListener('click', (e) => jump(e, true));
      vout.wrap.addEventListener('click', (e) => jump(e, false));
      const inLbl = H('div', { class: 'ct-lbl' });
      const outLbl = H('div', { class: 'ct-lbl' });
      const math = H('div', { class: 'ct-sl-math', 'aria-live': 'off' });
      animBar.replaceChildren(
        H('div', { class: 'ct-sl-bar' }, playB, backB, stepB, stopB, spd, fSeg, sSeg),
        H('div', { class: 'ct-sl-pos' }, scrub, pos),
        H('div', { class: 'ct-sl-body' },
          H('figure', { class: 'ct-sl-in' }, inLbl, vin.wrap, S.p ? H('figcaption', { class: 'ct-muted' }, X.sl.padN) : null),
          H('div', { class: 'ct-sl-mid' }, H('div', { class: 'ct-lbl' }, X.sl.math), math),
          H('figure', { class: 'ct-sl-out' }, outLbl, vout.wrap)),
        H('p', { class: 'ct-muted ct-sl-keys' }, X.sl.keys));
      anim.ui = { playB, pos, scrub, vin, vout, winBox, imgFrame, outCell, inLbl, outLbl, math, inNames };
      paintSlide();
    }
    /** Перерисовать вход (срез sl с отступом) и карту фильтра f до текущего окна. */
    function paintSlide() {
      if (!anim || !anim.ui) return;
      const S = R.stages[anim.idx];
      const P = R.stages[S.from];
      const u = anim.ui;
      const Tp = padded(P.T, anim.sl, S.p);
      const isImg = P.kind === 'input';
      paintTile({ T: Tp, c: 0, cv: u.vin.cv, mode: isImg ? 'image' : 'map', m: isImg ? 1 : scaleFor(P, anim.sl), signed: P.st.all.min < -1e-12 });
      paintTile({ T: S.T, c: anim.f, cv: u.vout.cv, mode: 'map', m: scaleFor(S, anim.f), signed: S.st.all.min < -1e-12 }, anim.pos + 1);
      u.inLbl.textContent = P.T.C > 1 || !isImg ? X.sl.inpOf(u.inNames[anim.sl] || X.chan(anim.sl + 1)) : X.sl.inp;
      u.outLbl.textContent = X.sl.outOf(S.names[anim.f]);
      const p = S.p;
      u.imgFrame.style.left = ((100 * p) / Tp.W).toFixed(3) + '%';
      u.imgFrame.style.top = ((100 * p) / Tp.H).toFixed(3) + '%';
      u.imgFrame.style.width = ((100 * P.T.W) / Tp.W).toFixed(3) + '%';
      u.imgFrame.style.height = ((100 * P.T.H) / Tp.H).toFixed(3) + '%';
    }
    function refreshSlide() {
      paintSlide();
      advance(0);
    }
    function togglePlay() {
      if (!anim) return;
      if (anim.pos >= anim.n - 1) anim.pos = -1;
      anim.playing = !anim.playing;
      syncBar();
      if (anim.playing) {
        anim.last = 0;
        anim.raf = root.requestAnimationFrame(tick);
      }
    }
    function syncBar() {
      if (!anim) return;
      const playB = btn(anim.playing ? X.anim.pause : X.anim.play, { small: true, icon: anim.playing ? 'pause' : 'play', onclick: () => togglePlay() });
      anim.ui.playB.replaceWith(playB);
      anim.ui.playB = playB;
    }
    function tick(ts) {
      if (!anim || !anim.playing) return;
      const dt = anim.last ? Math.min(100, ts - anim.last) : 16;
      anim.last = ts;
      // весь проход — около 10 секунд при скорости 1×; на маленьких картах — не медленнее 2,5 окна в секунду
      const per = Math.max(anim.n / 10, 2.5) * anim.speed;
      anim.acc += (dt / 1000) * per;
      const k = Math.floor(anim.acc);
      if (k > 0) {
        anim.acc -= k;
        advance(k);
      }
      if (anim.pos >= anim.n - 1) {
        anim.playing = false;
        syncBar();
        return;
      }
      anim.raf = root.requestAnimationFrame(tick);
    }
    function advance(k) {
      const S = R.stages[anim.idx];
      anim.pos = Math.min(anim.n - 1, Math.max(0, anim.pos + k));
      const i = Math.floor(anim.pos / S.T.W);
      const j = anim.pos % S.T.W;
      const rects = regionBack(R, anim.idx, i, i, j, j);
      tiles.forEach((t) => {
        if (t.idx === anim.idx) {
          paintTile(t, anim.pos + 1);
          setBox(t, t.c === anim.f ? { r0: i, r1: i, q0: j, q1: j } : null, true);
        } else if (t.idx === S.from) setBox(t, rects[S.from]);
        else setBox(t, null);
      });
      const u = anim.ui;
      const Wp = R.stages[S.from].T.W + 2 * S.p;
      const Hp = R.stages[S.from].T.H + 2 * S.p;
      u.winBox.style.left = ((100 * j * S.s) / Wp).toFixed(3) + '%';
      u.winBox.style.top = ((100 * i * S.s) / Hp).toFixed(3) + '%';
      u.winBox.style.width = ((100 * S.k) / Wp).toFixed(3) + '%';
      u.winBox.style.height = ((100 * S.k) / Hp).toFixed(3) + '%';
      paintTile({ T: S.T, c: anim.f, cv: u.vout.cv, mode: 'map', m: scaleFor(S, anim.f), signed: S.st.all.min < -1e-12 }, anim.pos + 1);
      u.outCell.style.left = ((100 * j) / S.T.W).toFixed(3) + '%';
      u.outCell.style.top = ((100 * i) / S.T.H).toFixed(3) + '%';
      u.outCell.style.width = (100 / S.T.W).toFixed(3) + '%';
      u.outCell.style.height = (100 / S.T.H).toFixed(3) + '%';
      u.math.replaceChildren(...slideMath(i, j));
      u.pos.textContent = X.anim.pos(int(anim.pos + 1, lang), int(anim.n, lang), i + 1, j + 1);
      u.scrub.value = String(anim.pos);
      // На узком экране разбор клетки — нижняя шторка: студия уже показывает весь расчёт, шторка закрыла бы её.
      if (wide()) {
        inspBody.replaceChildren(...cellView({ idx: anim.idx, c: anim.f, i, j }, rects));
        insp.classList.add('has');
      }
    }
    function wide() { return !root.matchMedia || root.matchMedia('(min-width: 1000px)').matches; }
    /** Расчёт текущего окна: срез входа ⊙ срез ядра = произведения; сумма по срезам; + b = z; дальше активация. */
    function slideMath(i, j) {
      const S = R.stages[anim.idx];
      const st = cellChain(R, anim.idx, anim.f, i, j)[0];
      const C = st.win.length;
      const out = [convTrip(st, anim.sl, false, null)];
      if (C > 1) out.push(H('p', { class: 'ct-muted' }, X.sl.chSum(st.sums.map((v, c) => (c === anim.sl ? '[' + f(v) + ']' : f(v))).join(' + ') + ' = ' + f(st.sum, 3))));
      out.push(H('p', { class: 'ct-eqn' }, X.insp.sum + ' ' + f(st.sum, 3) + ' + ' + X.insp.bias + ' ' + f(st.b) + ' = ' + f(st.z, 3)));
      const nx = R.stages[anim.idx + 1];
      if (nx && nx.kind === 'act' && nx.from === anim.idx) {
        const a = at(nx.T, anim.f, i, j);
        out.push(H('p', { class: 'ct-muted' }, X.sl.then(X.ACT[nx.fn]) + ': ' + f(st.z, 3) + ' → ' + f(a, 3)));
      }
      return out;
    }
    function stopAnim(quiet) {
      if (!anim) return;
      if (anim.raf) root.cancelAnimationFrame(anim.raf);
      const idx = anim.idx;
      anim = null;
      animBar.hidden = true;
      animBar.remove();
      flow.classList.remove('animating');
      flow.querySelectorAll('.ct-stage.anim').forEach((e) => e.classList.remove('anim'));
      if (!quiet) {
        tiles.filter((t) => t.idx === idx).forEach((t) => paintTile(t));
        showCell(pinned);
      }
    }

    /* ---------- пересчёт */
    let pend = 0;
    function compute() {
      if (pend) return;
      pend = root.requestAnimationFrame(() => {
        pend = 0;
        doCompute();
      });
    }
    function doCompute() {
      const img = image();
      const tk = pref.src === 'task' && task;
      const spec = tk ? taskSpec(task, lang) : classicSpec(pref, pref.color === 'rgb' ? 3 : 1, lang);
      let X0 = fromImage(img, pref.size, pref.size, spec.ch, pref.invert);
      if (spec.range) X0 = scaleT(X0, spec.range.lo, spec.range.hi);
      R = run(spec, X0);
      lastSpec = spec;
      if (!tk) {
        taskInfo.hidden = true;
      } else {
        const s = task.cnn;
        taskInfo.hidden = false;
        taskInfo.textContent = X.taskInfo({ shape: s.K.length + '×' + s.x.length + '×' + s.K[0][0].length + '×' + s.K[0][0].length, title: task.title || task.key, s: s.stride, p: s.pad, act: X.ACT[s.act], pool: s.pool === 'none' ? X.none : X[s.pool], C: s.x.length, lo: f(spec.range.lo), hi: f(spec.range.hi) });
      }
      origCv.width = 128;
      origCv.height = 128;
      if (src.kind !== 'draw') {
        const T = fromImage(img, 128, 128, 'rgb', false);
        const im = origCv.getContext('2d').createImageData(128, 128);
        for (let k = 0; k < 128 * 128; k++) {
          for (let c = 0; c < 3; c++) im.data[k * 4 + c] = Math.round(255 * T.d[c * 128 * 128 + k]);
          im.data[k * 4 + 3] = 255;
        }
        origCv.getContext('2d').putImageData(im, 0, 0);
      }
      const sum = summary(R, lang);
      const lines = change ? diff(prevSum, sum, change, lang) : [];
      prevSum = sum;
      change = null;
      chgBox.hidden = !lines.length;
      chgBox.replaceChildren(H('strong', null, X.chg + ': '), ...lines.map((l) => H('span', null, l + ' ')));
      expNote = expMsg && lines.length ? lines : null;
      expMsg = false;
      if (lines.length) {
        chgBox.classList.remove('flash');
        void chgBox.offsetWidth;
        chgBox.classList.add('flash');
      }
      render();
    }

    subs.add((what) => {
      if (!box.isConnected) return;
      const had = task;
      task = curTask;
      if (what === 'use') {
        const nm = (t) => X.task + ' «' + (t.title || t.key) + '»';
        if (pref.src !== 'task') setChange('src', X.classic, nm(task));
        else if (had && had !== task) setChange('src', nm(had), nm(task));
        pref.src = 'task';
        save();
      }
      drawNet();
      if (what === 'use' || pref.src === 'task') compute();
    });
    if (MC.bus) {
      MC.bus.on('themechange', () => {
        if (!R || !box.isConnected) return;
        root.setTimeout(() => {
          paintAll();
          paintExp();
          if (anim) paintSlide();
        }, 30);
      });
    }
    if (pref.src === 'task' && !task) pref.src = 'classic';
    drawNet();
    refreshImg();
    return { el: box };
  }

  function autoMount() {
    const host = doc && doc.getElementById('cn-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, { lang: MC.lang || 'ru' });
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);

  MC.cnnTest = {
    TXT, KER, KIDS, L2, L2IDS, CORNER_B, SAMPLES, SIDS, sample, raster, fromImage, fromNested, toNested, tensor, at, conv, act, pool, stats,
    classicSpec, taskSpec, taskRange, run, taskPass, regionBack, cellChain, explain, rfText, summary, diff, fmt, int, pct,
    mulberry32, shiftT, noiseT, chan, subT, relChange, topCells, kSum, kSq, perC, ringMean, visShare, stageName, EXP_IDS, EXP_SIZES, expBase, experiment,
    setProblem, useProblem, cardLink, mount,
  };
})(typeof window !== 'undefined' ? window : globalThis);
