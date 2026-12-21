/* =====================================================================================
 * Встроенный набор тренажёра «Свёрточная сеть» (MC.cnnBank): задачи, которые работают без ИИ-сервера.
 * Каждую задачу проверяет validate ядра (tests/js/cnntrainer.test.js): устройство сети в пределах LIM, нет излома
 * ReLU, нет ничьих в окне max-пулинга, числа конечны, потери после каждого шага меньше, чем до него. Тексты — на трёх языках.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const cnn = (x, K, b, o) => Object.assign({ x, K, b, stride: 1, pad: 0, act: 'relu', pool: 'none', pstride: 2, out: 'id', loss: 'mse', eta: 0.1, steps: 1, gx: false }, o);
  MC.cnnBank = [
    // ------------------------------------------------------------------ уровень 1
    {
      key: 'cn-first-33', kind: 'cnn', level: 1,
      title: t3('Первая свёртка: 3×3 и ядро 2×2', 'The first convolution: 3×3 and a 2×2 kernel', 'Birinchi svyortka: 3×3 va 2×2 yadro'),
      story: t3('Картинка 3×3, одно ядро 2×2 скользит с шагом 1 — получается карта 2×2. Дальше ReLU и один линейный выход.', 'A 3×3 picture, one 2×2 kernel slides with stride 1 — the result is a 2×2 map. Then ReLU and one linear output.', '3×3 rasm, bitta 2×2 yadro 1 qadam bilan siljiydi — 2×2 xarita hosil bo‘ladi. Keyin ReLU va bitta chiziqli chiqish.'),
      idea: t3('Одно и то же ядро умножается на каждое окно: поэтому $\\frac{\\partial L}{\\partial k_{uv}}$ — сумма по всем четырём окнам.', 'The same kernel multiplies every window: that is why $\\frac{\\partial L}{\\partial k_{uv}}$ is a sum over all four windows.', 'Bitta yadro har bir oynaga ko‘paytiriladi: shuning uchun $\\frac{\\partial L}{\\partial k_{uv}}$ — to‘rtala oyna bo‘yicha yig‘indi.'),
      cnn: cnn([[[2, 0, 1], [1, 0, 2], [0, 2, 0]]], [[[[-1, 1], [1, 1]]]], [-0.5], { W: [[1, 0.5, -1, -0.5]], c: [0], y: [1], eta: 0.1 }),
    },
    {
      key: 'cn-edge-s2', kind: 'cnn', level: 1,
      title: t3('Детектор вертикального края, шаг 2', 'A vertical edge detector, stride 2', 'Vertikal chegara detektori, qadam 2'),
      story: t3('Слева на картинке тёмное (0), справа светлое (1–2). Ядро $\\begin{pmatrix}-1 & 1\\\\ -1 & 1\\end{pmatrix}$ откликается там, где яркость растёт слева направо; шаг 2 — окна не перекрываются.', 'The left of the picture is dark (0), the right is bright (1–2). The kernel $\\begin{pmatrix}-1 & 1\\\\ -1 & 1\\end{pmatrix}$ responds where the brightness grows from left to right; stride 2 — the windows do not overlap.', 'Rasmning chapi qorong‘i (0), o‘ngi yorug‘ (1–2). $\\begin{pmatrix}-1 & 1\\\\ -1 & 1\\end{pmatrix}$ yadro yorqinlik chapdan o‘ngga o‘sadigan joyda javob beradi; qadam 2 — oynalar ustma-ust tushmaydi.'),
      idea: t3('При шаге 2 каждый пиксель входа попадает ровно в одно окно — в сумме $\\frac{\\partial L}{\\partial k_{uv}}$ у каждого окна свой пиксель.', 'With stride 2 every input pixel falls into exactly one window — in the sum $\\frac{\\partial L}{\\partial k_{uv}}$ each window brings its own pixel.', '2 qadamda kirishning har bir pikseli aynan bitta oynaga tushadi — $\\frac{\\partial L}{\\partial k_{uv}}$ yig‘indisida har oynaning o‘z pikseli bor.'),
      cnn: cnn([[[0, 1, 1, 2], [0, 1, 1, 2], [0, 0, 1, 2], [0, 0, 1, 1]]], [[[[-1, 1], [-1, 1]]]], [-0.5], { stride: 2, W: [[-1, -1, -1, 0.5]], c: [0], y: [2], eta: 0.02 }),
    },
    {
      key: 'cn-maxpool-44', kind: 'cnn', level: 1,
      title: t3('Max-пулинг с перекрытием', 'Overlapping max pooling', 'Ustma-ust max-puling'),
      story: t3('Карта 3×3 после ReLU сжимается max-пулингом 2×2 с шагом 1 — окна перекрываются. Только прямой и обратный проход.', 'A 3×3 map after ReLU is compressed by 2×2 max pooling with stride 1 — the windows overlap. Only the forward and backward pass.', 'ReLU dan keyingi 3×3 xarita 1 qadamli 2×2 max-puling bilan siqiladi — oynalar ustma-ust tushadi. Faqat to‘g‘ri va teskari o‘tish.'),
      idea: t3('Градиент max-пулинга идёт только в победившую клетку окна; если клетка побеждает в двух окнах, её вклады складываются.', 'The max-pooling gradient goes only to the winning cell of the window; if a cell wins in two windows, its contributions add up.', 'Max-puling gradiyenti faqat oynaning g‘olib katagiga boradi; katak ikki oynada g‘olib bo‘lsa, hissalari qo‘shiladi.'),
      cnn: cnn([[[0, 1, 0, 1], [0, 0, 1, 2], [2, 1, 1, 0], [0, 1, 0, 1]]], [[[[1, -1], [-1, -1]]]], [0.5], { pool: 'max', pstride: 1, W: [[0.5, 0.5, -1, -1]], c: [0], y: [1], eta: 0.01, steps: 0 }),
    },
    {
      key: 'cn-avgpool-33', kind: 'cnn', level: 1,
      title: t3('Усредняющий пулинг до одного числа', 'Average pooling down to one number', 'Bitta songacha o‘rtacha puling'),
      story: t3('Карта 2×2 усредняется в одно число — так в конце сетей работает глобальный усредняющий пулинг.', 'The 2×2 map is averaged into one number — this is how global average pooling works at the end of networks.', '2×2 xarita bitta songa o‘rtachalanadi — tarmoqlar oxiridagi global o‘rtacha puling shunday ishlaydi.'),
      idea: t3('Назад через среднее каждая клетка получает четверть градиента: $\\frac{\\partial L}{\\partial a_{ij}} = \\frac14\\frac{\\partial L}{\\partial p}$; у погашенных ReLU он дальше не идёт.', 'Back through the average every cell gets a quarter of the gradient: $\\frac{\\partial L}{\\partial a_{ij}} = \\frac14\\frac{\\partial L}{\\partial p}$; at switched-off ReLUs it goes no further.', 'O‘rtacha orqali orqaga har katak gradiyentning chorak qismini oladi: $\\frac{\\partial L}{\\partial a_{ij}} = \\frac14\\frac{\\partial L}{\\partial p}$; so‘ngan ReLU larda u davom etmaydi.'),
      cnn: cnn([[[2, 0, 1], [0, 2, 2], [1, 0, 2]]], [[[[-0.5, -0.5], [0, 0.5]]]], [0.5], { pool: 'avg', W: [[1]], c: [0], y: [1], eta: 0.5 }),
    },
    // ------------------------------------------------------------------ уровень 2
    {
      key: 'cn-sig-bce', kind: 'cnn', level: 2,
      title: t3('Сигмоида в карте и вероятность на выходе', 'A sigmoid in the map and a probability at the output', 'Xaritada sigmoida va chiqishda ehtimollik'),
      story: t3('Классификатор «есть узор / нет узора»: сигмоида в свёрточном слое и на выходе, бинарная перекрёстная энтропия.', 'A “pattern / no pattern” classifier: a sigmoid in the convolutional layer and at the output, binary cross-entropy.', '«Naqsh bor / yo‘q» klassifikatori: svyortka qatlamida va chiqishda sigmoida, binar kross-entropiya.'),
      idea: t3('Сигмоида с перекрёстной энтропией дают $\\delta^{\\circ} = \\hat y - y$, а внутри карты $\\sigma\'(z) = a(1 - a)$ берётся из уже посчитанной активации.', 'A sigmoid with cross-entropy gives $\\delta^{\\circ} = \\hat y - y$, and inside the map $\\sigma\'(z) = a(1 - a)$ is taken from the activation already computed.', 'Kross-entropiyali sigmoida $\\delta^{\\circ} = \\hat y - y$ beradi, xarita ichida esa $\\sigma\'(z) = a(1 - a)$ allaqachon hisoblangan aktivatsiyadan olinadi.'),
      cnn: cnn([[[1, 0, 1], [0, 0, 1], [1, 1, 0]]], [[[[0, 1], [0, 1]]]], [0], { act: 'sig', W: [[0.5, 0.5, -1, 1]], c: [0], out: 'sig', loss: 'bce', y: [1], eta: 1 }),
    },
    {
      key: 'cn-tanh-k3', kind: 'cnn', level: 2,
      title: t3('Ядро 3×3, tanh и max-пулинг', 'A 3×3 kernel, tanh and max pooling', '3×3 yadro, tanh va max-puling'),
      story: t3('Вход 4×4, ядро 3×3 даёт карту 2×2; max-пулинг 2×2 оставляет одно число — самый сильный отклик узора.', 'A 4×4 input, a 3×3 kernel gives a 2×2 map; 2×2 max pooling keeps one number — the strongest response of the pattern.', '4×4 kirish, 3×3 yadro 2×2 xarita beradi; 2×2 max-puling bitta sonni qoldiradi — naqshning eng kuchli javobi.'),
      idea: t3('Размер карты $(H - k)/s + 1 = (4 - 3)/1 + 1 = 2$; градиент ядра собирается только из окна, победившего в пулинге.', 'The map size is $(H - k)/s + 1 = (4 - 3)/1 + 1 = 2$; the kernel gradient is collected only from the window that won the pooling.', 'Xarita o‘lchami $(H - k)/s + 1 = (4 - 3)/1 + 1 = 2$; yadro gradiyenti faqat pulingda g‘olib oynadan yig‘iladi.'),
      cnn: cnn([[[1, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 0], [1, 1, 1, 0]]], [[[[0, 0, 1], [-1, 0, 0], [0, 0, 1]]]], [0], { act: 'tanh', pool: 'max', W: [[-1]], c: [0], y: [1], eta: 0.2 }),
    },
    {
      key: 'cn-pad1', kind: 'cnn', level: 2,
      title: t3('Нулевой отступ: карта того же размера', 'Zero padding: a map of the same size', 'Nol bilan to‘ldirish: shu o‘lchamdagi xarita'),
      story: t3('Ядро 3×3 с отступом 1 — вокруг картинки рамка из нулей, и карта остаётся 3×3. Затем max-пулинг 2×2 с шагом 1.', 'A 3×3 kernel with padding 1 — a frame of zeros around the picture, and the map stays 3×3. Then 2×2 max pooling with stride 1.', '1 chekka to‘ldirishli 3×3 yadro — rasm atrofida nollardan ramka, xarita 3×3 bo‘lib qoladi. Keyin 1 qadamli 2×2 max-puling.'),
      idea: t3('$(H + 2p - k)/s + 1 = (3 + 2 - 3)/1 + 1 = 3$. Нули рамки умножаются на ядро, но в градиент ядра ничего не дают.', '$(H + 2p - k)/s + 1 = (3 + 2 - 3)/1 + 1 = 3$. The zeros of the frame are multiplied by the kernel but add nothing to the kernel gradient.', '$(H + 2p - k)/s + 1 = (3 + 2 - 3)/1 + 1 = 3$. Ramka nollari yadroga ko‘paytiriladi, lekin yadro gradiyentiga hech narsa qo‘shmaydi.'),
      cnn: cnn([[[2, 1, 0], [2, 0, 2], [1, 0, 1]]], [[[[0, 0, 1], [0, 1, -1], [0, 0, -1]]]], [0.5], { pad: 1, pool: 'max', pstride: 1, W: [[1, 0.5, -1, 1]], c: [0], y: [1], eta: 0.05 }),
    },
    {
      key: 'cn-2ch', kind: 'cnn', level: 2,
      title: t3('Два канала входа', 'Two input channels', 'Ikki kirish kanali'),
      story: t3('У картинки два канала (как два цвета). Фильтр — пара ядер 2×2, по одному на канал; их отклики складываются в одну карту.', 'The picture has two channels (like two colours). The filter is a pair of 2×2 kernels, one per channel; their responses add up into one map.', 'Rasmda ikki kanal bor (ikki rangdek). Filtr — juft 2×2 yadro, har kanalga bittadan; ularning javoblari bitta xaritaga qo‘shiladi.'),
      idea: t3('$z_{ij} = \\sum_c\\sum_{u,v} k_{c,uv}\\,x_{c,\\ldots} + b$ — одна сумма по каналам и окну; ядро каждого канала получает свой градиент из своего канала.', '$z_{ij} = \\sum_c\\sum_{u,v} k_{c,uv}\\,x_{c,\\ldots} + b$ — one sum over the channels and the window; the kernel of each channel gets its own gradient from its own channel.', '$z_{ij} = \\sum_c\\sum_{u,v} k_{c,uv}\\,x_{c,\\ldots} + b$ — kanallar va oyna bo‘yicha bitta yig‘indi; har kanal yadrosi o‘z gradiyentini o‘z kanalidan oladi.'),
      cnn: cnn([[[2, 1, 0], [0, 0, 0], [2, 2, 1]], [[1, 2, 1], [2, 1, 0], [0, 2, 0]]], [[[[-1, 0], [1, 0]], [[-1, 1], [0, 0]]]], [0], { W: [[1, -0.5, -0.5, 1]], c: [0], y: [2], eta: 0.01 }),
    },
    {
      key: 'cn-2f-bce', kind: 'cnn', level: 2,
      title: t3('Два фильтра: вертикаль и горизонталь', 'Two filters: vertical and horizontal', 'Ikki filtr: vertikal va gorizontal'),
      story: t3('Первый фильтр смотрит на вертикальные линии, второй — на горизонтальные; шаг 2, сигмоида, вероятность на выходе.', 'The first filter looks at vertical lines, the second at horizontal ones; stride 2, a sigmoid, a probability at the output.', 'Birinchi filtr vertikal chiziqlarga, ikkinchisi gorizontal chiziqlarga qaraydi; qadam 2, sigmoida, chiqishda ehtimollik.'),
      idea: t3('Две карты выпрямляются друг за другом: $\\mathbf h = (p_{1,11}, \\dots, p_{1,22}, p_{2,11}, \\dots)$, и градиент назад раскладывается по тем же местам.', 'The two maps are flattened one after another: $\\mathbf h = (p_{1,11}, \\dots, p_{1,22}, p_{2,11}, \\dots)$, and the gradient is laid back into the same places.', 'Ikki xarita ketma-ket tekislanadi: $\\mathbf h = (p_{1,11}, \\dots, p_{1,22}, p_{2,11}, \\dots)$, gradiyent esa orqaga xuddi shu joylarga taqsimlanadi.'),
      cnn: cnn([[[1, 0, 2, 0], [1, 1, 2, 2], [2, 0, 0, 1], [1, 2, 1, 2]]], [[[[1, 0], [1, 0]]], [[[0, 1], [0, 0]]]], [-0.5, -0.5], { stride: 2, act: 'sig', W: [[1, -1, -1, -0.5, -1, -1, 0.5, 1]], c: [0], out: 'sig', loss: 'bce', y: [1], eta: 0.5 }),
    },
    {
      key: 'cn-s2p1-avg', kind: 'cnn', level: 2,
      title: t3('Шаг 2 и отступ 1 вместе', 'Stride 2 and padding 1 together', 'Qadam 2 va chekka to‘ldirish 1 birga'),
      story: t3('Вход 4×4 с рамкой из нулей, ядро 3×3 с шагом 2 даёт карту 2×2, усредняющий пулинг — одно число.', 'A 4×4 input with a frame of zeros, a 3×3 kernel with stride 2 gives a 2×2 map, average pooling gives one number.', 'Nollar ramkasi bilan 4×4 kirish, 2 qadamli 3×3 yadro 2×2 xarita beradi, o‘rtacha puling — bitta son.'),
      idea: t3('$\\lfloor(4 + 2 - 3)/2\\rfloor + 1 = 2$: окно $(i, j)$ начинается в строке $2(i - 1) + 1 - 1$ дополненной картинки.', '$\\lfloor(4 + 2 - 3)/2\\rfloor + 1 = 2$: the window $(i, j)$ starts at row $2(i - 1) + 1 - 1$ of the padded picture.', '$\\lfloor(4 + 2 - 3)/2\\rfloor + 1 = 2$: $(i, j)$ oyna to‘ldirilgan rasmning $2(i - 1) + 1 - 1$ satridan boshlanadi.'),
      cnn: cnn([[[0, 1, 1, 2], [2, 2, 2, 1], [1, 1, 0, 0], [0, 1, 2, 1]]], [[[[-1, 1, 1], [1, -1, 0], [0, 0, -1]]]], [-0.5], { stride: 2, pad: 1, pool: 'avg', W: [[-1]], c: [0], y: [1], eta: 0.1 }),
    },
    {
      key: 'cn-gx-33', kind: 'cnn', level: 2,
      title: t3('Градиент по входу: что важно для сети', 'The input gradient: what matters to the network', 'Kirish bo‘yicha gradiyent: tarmoq uchun nima muhim'),
      story: t3('Только прямой и обратный проход, но обратный — до самой картинки: какой пиксель сильнее всего меняет потери.', 'Only the forward and backward pass, but the backward one goes down to the picture itself: which pixel changes the loss most.', 'Faqat to‘g‘ri va teskari o‘tish, lekin teskarisi rasmning o‘zigacha: qaysi piksel yo‘qotishni eng ko‘p o‘zgartiradi.'),
      idea: t3('$\\frac{\\partial L}{\\partial x_{rq}} = \\sum \\delta_{ij}\\,k_{uv}$ по всем окнам, накрывающим пиксель, — это полная свёртка $\\Delta$ с перевёрнутым ядром.', '$\\frac{\\partial L}{\\partial x_{rq}} = \\sum \\delta_{ij}\\,k_{uv}$ over all windows covering the pixel — this is the full convolution of $\\Delta$ with the flipped kernel.', '$\\frac{\\partial L}{\\partial x_{rq}} = \\sum \\delta_{ij}\\,k_{uv}$ pikselni yopadigan barcha oynalar bo‘yicha — bu $\\Delta$ ning aylantirilgan yadro bilan to‘liq svyortkasi.'),
      cnn: cnn([[[2, 2, 2], [0, 1, 0], [2, 1, 2]]], [[[[-1, 0], [1, 0]]]], [0.5], { W: [[0.5, -1, 1, 1]], c: [0], y: [2], eta: 0.01, steps: 0, gx: true }),
    },
    // ------------------------------------------------------------------ уровень 3
    {
      key: 'cn-soft-2f', kind: 'cnn', level: 3,
      title: t3('Два фильтра, max-пулинг и softmax', 'Two filters, max pooling and softmax', 'Ikki filtr, max-puling va softmax'),
      story: t3('Каждый фильтр сжимается max-пулингом в одно число — «насколько этот узор есть на картинке»; softmax выбирает из двух классов, правильный — первый.', 'Each filter is compressed by max pooling into one number — “how much of this pattern is in the picture”; softmax picks one of two classes, the correct one is the first.', 'Har filtr max-puling bilan bitta songa siqiladi — «bu naqsh rasmda qanchalik bor»; softmax ikki sinfdan birini tanlaydi, to‘g‘risi — birinchisi.'),
      idea: t3('$\\boldsymbol\\delta^{\\circ} = \\hat{\\mathbf y} - \\mathbf y$, затем $\\frac{\\partial L}{\\partial \\mathbf h} = W^{\\mathsf T}\\boldsymbol\\delta^{\\circ}$ — у каждого признака вклад от обоих классов.', '$\\boldsymbol\\delta^{\\circ} = \\hat{\\mathbf y} - \\mathbf y$, then $\\frac{\\partial L}{\\partial \\mathbf h} = W^{\\mathsf T}\\boldsymbol\\delta^{\\circ}$ — each feature gets contributions from both classes.', '$\\boldsymbol\\delta^{\\circ} = \\hat{\\mathbf y} - \\mathbf y$, keyin $\\frac{\\partial L}{\\partial \\mathbf h} = W^{\\mathsf T}\\boldsymbol\\delta^{\\circ}$ — har belgiga ikkala sinfdan hissa.'),
      cnn: cnn([[[1, 2, 0], [0, 0, 0], [0, 2, 0]]], [[[[0, -1], [1, -1]]], [[[-1, 1], [-1, 0]]]], [-0.5, 0.5], { pool: 'max', W: [[1, -0.5], [0.5, 1]], c: [0, 0], out: 'softmax', loss: 'ce', y: [1, 0], eta: 0.1 }),
    },
    {
      key: 'cn-2ch-2f-2steps', kind: 'cnn', level: 3,
      title: t3('Два канала, два фильтра, два шага', 'Two channels, two filters, two steps', 'Ikki kanal, ikki filtr, ikki qadam'),
      story: t3('Полный свёрточный слой: 2 канала × 2 фильтра = 4 ядра 2×2, tanh, усредняющий пулинг, сигмоида на выходе. Сделайте два шага обучения.', 'A complete convolutional layer: 2 channels × 2 filters = 4 kernels 2×2, tanh, average pooling, a sigmoid output. Make two training steps.', 'To‘liq svyortka qatlami: 2 kanal × 2 filtr = 4 ta 2×2 yadro, tanh, o‘rtacha puling, chiqishda sigmoida. Ikki o‘qitish qadamini bajaring.'),
      idea: t3('Сигмоида с квадратичными потерями не сокращается: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$, и шаг приходится брать большим.', 'A sigmoid with the squared loss does not cancel: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$, and the step has to be large.', 'Kvadratik yo‘qotishli sigmoida qisqarmaydi: $\\delta^{\\circ} = (\\hat y - y)\\,\\hat y(1 - \\hat y)$, va qadamni katta olishga to‘g‘ri keladi.'),
      cnn: cnn([[[1, 0, 1], [1, 1, 1], [1, 1, 0]], [[1, 0, 0], [1, 0, 0], [0, 0, 1]]], [[[[1, 1], [1, -1]], [[0, 0], [-1, 1]]], [[[-1, 1], [-1, -1]], [[1, 1], [1, 1]]]], [0.5, -0.5], { pool: 'avg', act: 'tanh', W: [[-1, -0.5]], c: [0], out: 'sig', loss: 'mse', y: [1], eta: 1, steps: 2 }),
    },
    {
      key: 'cn-soft3-gx', kind: 'cnn', level: 3,
      title: t3('Три класса и градиент по картинке', 'Three classes and the gradient over the picture', 'Uch sinf va rasm bo‘yicha gradiyent'),
      story: t3('Два фильтра с шагом 2, восемь признаков, softmax на три класса (правильный — второй). В конце — карта важности пикселей $\\frac{\\partial L}{\\partial X}$.', 'Two filters with stride 2, eight features, softmax over three classes (the correct one is the second). At the end — the pixel importance map $\\frac{\\partial L}{\\partial X}$.', '2 qadamli ikki filtr, sakkiz belgi, uch sinfga softmax (to‘g‘risi — ikkinchisi). Oxirida — piksellar muhimligi xaritasi $\\frac{\\partial L}{\\partial X}$.'),
      idea: t3('Пиксель получает градиент от обоих фильтров: $\\frac{\\partial L}{\\partial x_{rq}} = \\sum_f \\sum \\delta_{f,ij}\\,k_{f,uv}$; при шаге 2 у каждого пикселя одно окно в каждом фильтре.', 'A pixel gets gradient from both filters: $\\frac{\\partial L}{\\partial x_{rq}} = \\sum_f \\sum \\delta_{f,ij}\\,k_{f,uv}$; with stride 2 each pixel has one window in each filter.', 'Piksel ikkala filtrdan gradiyent oladi: $\\frac{\\partial L}{\\partial x_{rq}} = \\sum_f \\sum \\delta_{f,ij}\\,k_{f,uv}$; 2 qadamda har pikselning har filtrda bitta oynasi bor.'),
      cnn: cnn([[[1, 0, 1, 2], [2, 1, 2, 2], [0, 2, 0, 0], [2, 0, 1, 0]]], [[[[-1, 1], [1, 1]]], [[[1, -1], [0, 0]]]], [0, -0.5], {
        stride: 2, W: [[-1, 1, -1, -1, 1, 1, 1, 1], [1, 1, -1, 0, -1, 0, 0, -1], [1, -1, 1, 0, -1, 0, 0, 0]], c: [0, 0, 0], out: 'softmax', loss: 'ce', y: [0, 1, 0], eta: 0.05, gx: true,
      }),
    },
    {
      key: 'cn-55-k3s2', kind: 'cnn', level: 3,
      title: t3('Картинка 5×5: ядро 3×3 с шагом 2', 'A 5×5 picture: a 3×3 kernel with stride 2', '5×5 rasm: 2 qadamli 3×3 yadro'),
      story: t3('Два фильтра 3×3 с шагом 2 дают карты 2×2, max-пулинг — по одному числу, softmax — два класса. Два шага обучения.', 'Two 3×3 filters with stride 2 give 2×2 maps, max pooling — one number each, softmax — two classes. Two training steps.', '2 qadamli ikki 3×3 filtr 2×2 xaritalar beradi, max-puling — bittadan son, softmax — ikki sinf. Ikki o‘qitish qadami.'),
      idea: t3('Окна с шагом 2 перекрываются на одну строку и столбец: средний пиксель картинки участвует во всех четырёх окнах.', 'Windows with stride 2 overlap by one row and one column: the middle pixel of the picture takes part in all four windows.', '2 qadamli oynalar bitta satr va ustunga ustma-ust tushadi: rasmning o‘rta pikseli to‘rtala oynada qatnashadi.'),
      cnn: cnn([[[0, 0, 1, 1, 1], [1, 1, 1, 0, 1], [0, 1, 1, 0, 1], [1, 0, 0, 1, 0], [1, 0, 1, 0, 0]]], [[[[0, 1, 1], [-1, 1, 1], [0, -1, 1]]], [[[1, 0, 0], [-1, 1, 1], [0, 1, 1]]]], [-1, -1], {
        stride: 2, pool: 'max', W: [[0.5, 0.5], [1, 1]], c: [0, 0], out: 'softmax', loss: 'ce', y: [1, 0], eta: 0.2, steps: 2,
      }),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
