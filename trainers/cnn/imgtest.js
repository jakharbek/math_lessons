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
    pal: 'sign', scale: 'map', brush: 'thick',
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
    const tiles = [];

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
    const palSeg = seg(X.pal, [['sign', X.palSign], ['gray', X.palGray]], () => pref.pal, (v) => { pref.pal = v; save(); paintAll(); });
    const scSeg = seg(X.scale, [['map', X.scMap], ['layer', X.scLayer]], () => pref.scale, (v) => { pref.scale = v; save(); paintAll(); });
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
    netBox.append(H('h3', null, X.net), srcSeg, taskNote, taskInfo, l1Box, l2Lbl, l2Box, H('div', { class: 'ct-row ct-view' }, palSeg, scSeg));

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
    const box = H('div', { class: 'ct' },
      H('div', { class: 'ct-top' }, imgBox, netBox),
      chgBox,
      H('div', { class: 'ct-main' }, H('div', { class: 'ct-flowc' }, legend, hintN, errBox, flow, sumBox, tpBox), insp));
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
        H('figcaption', null, kern || null, H('span', { class: 'ct-tn' }, label), sub ? H('span', { class: 'ct-tr' }, sub) : null, range ? H('span', { class: 'ct-tr' }, range) : null));
    }

    function render() {
      tiles.length = 0;
      stopAnim(true);
      flow.replaceChildren();
      errBox.hidden = !R.error;
      const chN = X.chN[R.stages[0].T.C === 3 ? 'rgb' : R.stages[0].T.C === 2 ? 'rg' : 'gray'];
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
        if (S.kind === 'gap') el.append(H('p', { class: 'ct-note' }, rfText(R, lang)));
        flow.append(el);
      });
      paintAll();
      renderSummary();
      renderTask();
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
        inspBody.replaceChildren(H('p', { class: 'ct-muted' }, X.insp.hint));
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
          for (let c = 0; c < C; c++) {
            if (!small) break;
            const wg = H('div', { class: 'ct-ng', style: { gridTemplateColumns: 'repeat(' + st.win[c].length + ', auto)' } }, ...st.win[c].flat().map((x) => H('span', { class: x.pad ? 'pad' : '' }, f(x.v))));
            blocks.push(H('div', { class: 'ct-trip' + (C > 2 ? ' compact' : '') },
              C > 1 ? H('div', { class: 'ct-lbl' }, X.insp.perCh(c + 1) + (chNames && chNames[c] ? ' · ' + chNames[c] : '')) : null,
              H('div', { class: 'ct-tri' },
                H('div', null, H('div', { class: 'ct-lbl' }, X.insp.win), wg),
                H('span', { class: 'ct-x' }, '⊙'),
                H('div', null, H('div', { class: 'ct-lbl' }, X.insp.ker), numGrid(st.K[c])),
                H('div', { class: 'ct-eqg' }, H('span', { class: 'ct-x' }, '='), H('div', null, H('div', { class: 'ct-lbl' }, X.insp.prod), numGrid(st.prod[c])))),
              C > 1 ? H('p', { class: 'ct-muted' }, 'Σ = ' + f(st.sums[c], 3)) : null));
          }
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

    /* ---------- скольжение ядра */
    const animBar = H('div', { class: 'ct-anim', hidden: true });
    function startAnim(idx) {
      if (anim && anim.idx === idx) return togglePlay();
      stopAnim(true);
      const S = R.stages[idx];
      const n = S.T.H * S.T.W;
      anim = { idx, n, pos: 0, playing: !reduced, speed: 1, last: 0, acc: 0 };
      const st = flow.querySelector('.ct-stage[data-i="' + idx + '"]');
      flow.classList.add('animating');
      st.classList.add('anim');
      const playB = btn(X.anim.pause, { small: true, icon: 'pause', onclick: () => togglePlay() });
      const stepB = btn(X.anim.step, { small: true, icon: 'step', onclick: () => { anim.playing = false; advance(1); syncBar(); } });
      const stopB = btn(X.anim.stop, { small: true, icon: 'stop', onclick: () => stopAnim() });
      const spd = seg(X.anim.speed, [[0.5, '½×'], [1, '1×'], [2, '2×'], [4, '4×']], () => anim && anim.speed, (v) => { if (anim) anim.speed = v; });
      const pos = H('span', { class: 'ct-apos' });
      animBar.replaceChildren(playB, stepB, stopB, spd, pos);
      anim.ui = { playB, pos };
      animBar.hidden = false;
      st.querySelector('.ct-sh').after(animBar);
      advance(0);
      syncBar();
      if (anim.playing) anim.raf = root.requestAnimationFrame(tick);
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
      tiles.forEach((t) => {
        if (t.idx === anim.idx) {
          paintTile(t, anim.pos + 1);
          setBox(t, { r0: i, r1: i, q0: j, q1: j }, true);
        } else if (t.idx === S.from) {
          const rc = regionBack(R, anim.idx, i, i, j, j)[S.from];
          setBox(t, rc);
        } else setBox(t, null);
      });
      anim.ui.pos.textContent = X.anim.pos(int(anim.pos + 1, lang), int(anim.n, lang), i + 1, j + 1);
      inspBody.replaceChildren(...cellView({ idx: anim.idx, c: 0, i, j }, regionBack(R, anim.idx, i, i, j, j)));
      insp.classList.add('has');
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
    if (MC.bus) MC.bus.on('themechange', () => { if (R && box.isConnected) root.setTimeout(paintAll, 30); });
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
    setProblem, useProblem, cardLink, mount,
  };
})(typeof window !== 'undefined' ? window : globalThis);
