/* =====================================================================================
 * Тренажёр «Нейронная сеть» — «Что по чему» на сети задачи (MC.nnWbw): производная любой величины сети по любой
 * другой, как в статье articles/what-by-what, но на сети, которую решает ученик (архитектура Dense).
 *
 * Чистая часть (работает в Node, tests/js/nntrainer.test.js):
 *   model(p, t)        — величины итерации t: входы x и ответ y (данные), веса W и сдвиги b (параметры), z и a
 *                        (промежуточные; у линейного слоя z и a — одна величина, у выхода она ŷ), потери L (итог).
 *                        У каждой вычисляемой — входы in (стрелки из её формулы), формула f, локальные производные d
 *                        по каждому входу и их TeX dtex; у каждой — ключи шагов ленты: fw (значение), bar (∂L/∂·).
 *   evaluate(M, over, pin) — прямой проход по схеме: over — новые значения заданных, pin — «приколотые» промежуточные.
 *   paths, deriv, kind, zeroWhy — пути по стрелкам, сумма по путям произведений локальных производных, вид пары
 *                        (self | leafTop | none | local | localAcc | acc | chain) и почему производная равна нулю.
 *   stages, backward   — обратный проход по схеме: L̄ = 1, дальше против стрелок q̄ = Σ c̄·∂c/∂q; z̄ = δ, W̄ = ∂L/∂W.
 *   pairTex, viaTex, barTex — формулы панели: по путям (буквами, формулами, числами), через соседей сверху, накопленная.
 * Другая архитектура: ADAPT[p.kind] = {model(p, t), text(lang)} — своя модель в том же виде (рекуррентная сеть —
 *   trainers/rnn/quant.js). Необязательное у модели: stages(), layout(ширина) (со своими стрелками segs и местами inst —
 *   у общего веса точек несколько), final(накопленные, формат) — строки градиента, softs — группы входов softmax, defBot.
 * Интерфейс:
 *   mount(p, o)        — блок карточки задачи (через cardExtra в custom.js): схема величин сети (широкий экран — слева
 *                        направо, узкий — сверху вниз; вес — точка на стрелке a_j → z_i, сдвиг — значок у z_i), выбор
 *                        верхней и нижней (щелчком по схеме или значками), пути и их вклады, проверка сдвигом, таблица
 *                        всех производных верхней, обратный проход по шагам. Числа шагов, которые ученик ещё не решил,
 *                        скрыты: «Показать числа» помечает шаги подсмотренными (минус звезда), как лист расшифровки.
 *                        В контрольной блока нет. Открыт ли — mc:nn-wbw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const arch = () => MC.nnArch && MC.nnArch.dense;
  /** Адаптеры других архитектур: p.kind → {model, text}. */
  const ADAPT = {};

  /* =================================================================================
   * Строки
   * ================================================================================= */
  const STR = {
    ru: {
      title: 'Что по чему: производная любой величины сети по любой',
      hint: 'Каждая величина сети — узел схемы, а стрелки берутся из формул: $z_i = \\sum_j w_{ij}a_j + b_i$ даёт стрелки $w_{ij}, a_j, b_i \\to z_i$. Вес — точка на стрелке $a_j \\to z_i$, сдвиг — значок $b$ у $z_i$. Выберите верхнюю величину $T$ и нижнюю $B$: тренажёр найдёт все пути от $B$ к $T$, перемножит локальные производные вдоль каждого пути и сложит вклады путей.',
      link: 'Статья «Что по чему дифференцировать»',
      iter: 'Шаг обучения',
      view: 'Смотреть', views: { pair: 'Пару «верхняя — нижняя»', back: 'Обратный проход' },
      pick: 'Щелчок по схеме выбирает', picks: { top: 'верхнюю', bot: 'нижнюю' },
      reset: 'Сбросить',
      aria: 'Схема величин сети: стрелки из формул',
      leg: { top: 'верхняя', bot: 'нижняя', anc: 'от них зависит верхняя', path: 'пути от нижней к верхней', off: 'на верхнюю не влияют', dot: 'вес', now: 'считаются на этом шаге', done: 'уже посчитаны' },
      grp: { in: 'Вход', layer: (l, out) => (out ? 'Выходной слой' : 'Слой ' + l), y: 'Ответ', L: 'Потери' },
      topIs: 'Верхняя', botIs: 'Нижняя',
      kindLong: {
        input: 'данные: в эту величину не входит ни одна стрелка',
        param: 'параметр: заданная величина, её меняет обучение',
        mid: 'промежуточная: вычисляется по своей формуле',
        out: 'итог: потери, после них ничего не вычисляется',
      },
      kinds: { input: 'данные', param: 'параметр', mid: 'промежуточная', out: 'итог' },
      canBelow: (n) => 'Снизу можно поставить (' + n + '):',
      zeroBelow: (n) => 'Пути нет, производная равна 0 (' + n + ')',
      pickBot: 'Выберите нижнюю величину — на схеме или в списке выше.',
      kindOf: {
        self: 'Величина по самой себе: производная равна $1$.',
        leafTop: 'Сверху стоит заданная величина: она ни от чего не зависит, поэтому её производная по любой другой величине равна $0$. Выберите сверху промежуточную величину или потери $L$.',
        local: 'Локальная производная: нижняя входит прямо в формулу верхней — одна стрелка.',
        localAcc: 'Локальная и накопленная сразу: нижняя входит прямо в формулу потерь.',
        acc: 'Накопленная производная $\\bar B = \\partial L/\\partial B$: сверху итог, а путь длиннее одной стрелки.',
        chain: 'Частичная цепочка: сверху промежуточная величина, не итог, а путь длиннее одной стрелки.',
      },
      paths: (n) => (n === 1 ? 'Путь один: локальные производные вдоль него перемножаются.' : 'Путей: ' + n + '. Вдоль каждого локальные производные перемножаются, а вклады путей складываются.'),
      more: (k) => 'ещё ' + k,
      zero: {
        after: (T, B) => 'Пути нет: ' + B + ' вычисляется позже, чем ' + T + '. Стрелки идут только вперёд, и когда ' + T + ' уже посчитана, ' + B + ' ещё нет.',
        apart: (T, B, list) => 'Пути нет: ' + B + ' не входит в формулу ' + T + ' ни прямо, ни через промежуточные величины' + (list ? ' — она идёт в ' + list + '.' : '.'),
        factors: (n) => (n === 1 ? 'Путь есть, но производная равна $0$: на нём стоит нулевой множитель.' : 'Пути есть, но производная равна $0$: на каждом пути стоит нулевой множитель.'),
        relu: (z, v) => '$\\operatorname{ReLU}\'(' + z + ') = 0$: нейрон выключен ($' + z + ' = ' + v + ' \\le 0$), ошибка через него не проходит.',
        input: (z, w, a) => '$\\dfrac{\\partial ' + z + '}{\\partial ' + w + '} = ' + a + ' = 0$: то, на что умножается вес, равно нулю.',
        weight: (z, a, w) => '$\\dfrac{\\partial ' + z + '}{\\partial ' + a + '} = ' + w + ' = 0$: вес равен нулю, по этой стрелке сигнал не идёт.',
        fit: (q, h, y, v) => '$\\dfrac{\\partial L}{\\partial ' + q + '} = 0$: выход совпал с правильным ответом, $' + h + ' = ' + y + ' = ' + v + '$.',
        ce0: (h, y) => '$\\dfrac{\\partial L}{\\partial ' + h + '} = -\\dfrac{' + y + '}{' + h + '} = 0$, потому что $' + y + ' = 0$: в перекрёстной энтропии $L = -\\sum_k y_k \\ln \\hat y_k$ остаётся только слагаемое правильного класса, а $\\ln ' + h + '$ умножается на ноль. Входы softmax при этом на потери влияют: через softmax они меняют и выход правильного класса.',
        other: (f) => 'Локальная производная $' + f + ' = 0$.',
        cancel: 'Не все вклады путей — нули, но в сумме они взаимно уничтожились.',
        shift: (B, zs) => 'Не все вклады путей — нули, но в сумме они взаимно уничтожились: ' + B + ' сдвигает все входы softmax ' + zs + ' на одно и то же, а от одинакового сдвига всех входов softmax не меняется.',
      },
      via: (B) => 'Короче — через величины, в которые ' + B + ' входит прямо: производную верхней по каждой из них мы уже знаем.',
      nudge: (h) => 'Проверка сдвигом: нижнюю сдвигаем на $\\pm h$, $h = ' + h + '$, всё остальное заданное — как было, и пересчитываем верхнюю.',
      nudgeOk: 'Совпадает с суммой по путям.',
      nudgeBad: 'Расходится с суммой по путям — производная в этой точке не определена.',
      pinned: 'Нижняя — промежуточная: её «прикалываем» к новому значению, а то, от чего она сама зависит, не трогаем.',
      closed: (list) => 'Числа скрыты: они выдают ответы шагов, которые вы ещё не решили, — ' + list + '.',
      show: 'Показать числа', showWarn: 'Эти шаги станут подсмотренными (минус звезда).',
      table: (T, n) => 'Все производные ' + T + ' по величинам ниже (' + n + ')',
      thB: 'Производная', thV: 'Значение', thK: 'Вид',
      short: { local: 'локальная', localAcc: 'локальная, накопленная', acc: 'накопленная', chain: 'частичная цепочка' },
      back: {
        first: 'Сначала', prev: 'Назад', next: 'Дальше', step: (k, n) => 'Шаг ' + k + ' из ' + n, keys: '← → — соседний шаг',
        s0: 'Прямой проход: у каждой величины — её значение. Обратный проход идёт против стрелок и начинается с потерь.',
        sL: '$\\bar L = \\dfrac{\\partial L}{\\partial L} = 1$ — с этого начинается обратный проход.',
        sK: (list) => 'Накопленные для ' + list + ': каждая — сумма по стрелкам, которые из неё выходят, $\\bar q = \\sum_c \\bar c\\cdot\\dfrac{\\partial c}{\\partial q}$. Все $\\bar c$ уже известны с прошлых шагов.',
        yNote: 'Правильный ответ $y$ — данные: его накопленную можно посчитать, но обучение его не меняет.',
        xNote: 'Входы $x$ — тоже данные: $\\bar x$ показывает, как потери откликаются на вход, но обучение входы не меняет — меняются только $W$ и $\\mathbf b$.',
        fin: 'Последние накопленные — градиент по параметрам. Это ровно $\\partial L/\\partial W$ и $\\partial L/\\partial \\mathbf b$ из шагов задачи, а накопленные для $z$ — ошибки слоёв: $\\bar z^{[l]} = \\delta^{[l]}$.',
      },
    },
    en: {
      title: 'What by what: the derivative of any network quantity with respect to any other',
      hint: 'Every quantity of the network is a node of the diagram, and the arrows come from the formulas: $z_i = \\sum_j w_{ij}a_j + b_i$ gives the arrows $w_{ij}, a_j, b_i \\to z_i$. A weight is a dot on the arrow $a_j \\to z_i$, a bias is the badge $b$ next to $z_i$. Pick the top quantity $T$ and the bottom one $B$: the trainer finds all paths from $B$ to $T$, multiplies the local derivatives along each path and adds up the contributions of the paths.',
      link: 'The article “What to differentiate with respect to what”',
      iter: 'Training step',
      view: 'Show', views: { pair: 'A “top — bottom” pair', back: 'Backward pass' },
      pick: 'A click on the diagram picks', picks: { top: 'the top one', bot: 'the bottom one' },
      reset: 'Reset',
      aria: 'Diagram of the network quantities: arrows from the formulas',
      leg: { top: 'top', bot: 'bottom', anc: 'the top one depends on them', path: 'paths from the bottom to the top', off: 'do not affect the top one', dot: 'weight', now: 'computed at this step', done: 'already computed' },
      grp: { in: 'Input', layer: (l, out) => (out ? 'Output layer' : 'Layer ' + l), y: 'Answer', L: 'Loss' },
      topIs: 'Top', botIs: 'Bottom',
      kindLong: {
        input: 'data: no arrow comes into this quantity',
        param: 'a parameter: a given quantity that training changes',
        mid: 'intermediate: computed by its own formula',
        out: 'the result: the loss, nothing is computed after it',
      },
      kinds: { input: 'data', param: 'a parameter', mid: 'intermediate', out: 'the result' },
      canBelow: (n) => 'Can be put at the bottom (' + n + '):',
      zeroBelow: (n) => 'No path, the derivative is 0 (' + n + ')',
      pickBot: 'Pick the bottom quantity — on the diagram or in the list above.',
      kindOf: {
        self: 'A quantity with respect to itself: the derivative is $1$.',
        leafTop: 'The top is a given quantity: it depends on nothing, so its derivative with respect to any other quantity is $0$. Put an intermediate quantity or the loss $L$ at the top.',
        local: 'A local derivative: the bottom enters the formula of the top directly — one arrow.',
        localAcc: 'Local and accumulated at once: the bottom enters the loss formula directly.',
        acc: 'An accumulated derivative $\\bar B = \\partial L/\\partial B$: the result is at the top, and the path is longer than one arrow.',
        chain: 'A partial chain: the top is an intermediate quantity, not the result, and the path is longer than one arrow.',
      },
      paths: (n) => (n === 1 ? 'There is one path: the local derivatives along it are multiplied.' : 'Paths: ' + n + '. Along each one the local derivatives are multiplied, and the contributions of the paths are added up.'),
      more: (k) => k + ' more',
      zero: {
        after: (T, B) => 'There is no path: ' + B + ' is computed later than ' + T + '. Arrows only go forward, and when ' + T + ' is already computed, ' + B + ' is not there yet.',
        apart: (T, B, list) => 'There is no path: ' + B + ' does not enter the formula of ' + T + ', neither directly nor through intermediate quantities' + (list ? ' — it goes into ' + list + '.' : '.'),
        factors: (n) => (n === 1 ? 'A path exists, but the derivative is $0$: it has a zero factor.' : 'Paths exist, but the derivative is $0$: every path has a zero factor.'),
        relu: (z, v) => '$\\operatorname{ReLU}\'(' + z + ') = 0$: the neuron is off ($' + z + ' = ' + v + ' \\le 0$), the error does not pass through it.',
        input: (z, w, a) => '$\\dfrac{\\partial ' + z + '}{\\partial ' + w + '} = ' + a + ' = 0$: what the weight is multiplied by equals zero.',
        weight: (z, a, w) => '$\\dfrac{\\partial ' + z + '}{\\partial ' + a + '} = ' + w + ' = 0$: the weight is zero, no signal goes along this arrow.',
        fit: (q, h, y, v) => '$\\dfrac{\\partial L}{\\partial ' + q + '} = 0$: the output matches the correct answer, $' + h + ' = ' + y + ' = ' + v + '$.',
        ce0: (h, y) => '$\\dfrac{\\partial L}{\\partial ' + h + '} = -\\dfrac{' + y + '}{' + h + '} = 0$ because $' + y + ' = 0$: in the cross-entropy $L = -\\sum_k y_k \\ln \\hat y_k$ only the term of the correct class remains, and $\\ln ' + h + '$ is multiplied by zero. The inputs of softmax still affect the loss: through softmax they also change the output of the correct class.',
        other: (f) => 'The local derivative $' + f + ' = 0$.',
        cancel: 'Not all contributions of the paths are zero, but they cancel out in the sum.',
        shift: (B, zs) => 'Not all contributions of the paths are zero, but they cancel out in the sum: ' + B + ' shifts all inputs of softmax ' + zs + ' by the same amount, and softmax does not change when all its inputs are shifted equally.',
      },
      via: (B) => 'Shorter — through the quantities that ' + B + ' enters directly: we already know the derivative of the top with respect to each of them.',
      nudge: (h) => 'Check by a nudge: move the bottom by $\\pm h$, $h = ' + h + '$, keep everything else given as it was, and recompute the top.',
      nudgeOk: 'It matches the sum over the paths.',
      nudgeBad: 'It differs from the sum over the paths — the derivative is not defined at this point.',
      pinned: 'The bottom is intermediate: we “pin” it to the new value and do not touch what it depends on itself.',
      closed: (list) => 'The numbers are hidden: they give away the answers of steps you have not solved yet — ' + list + '.',
      show: 'Show the numbers', showWarn: 'These steps will be marked as peeked (one star less).',
      table: (T, n) => 'All derivatives of ' + T + ' with respect to the quantities below (' + n + ')',
      thB: 'Derivative', thV: 'Value', thK: 'Kind',
      short: { local: 'local', localAcc: 'local, accumulated', acc: 'accumulated', chain: 'partial chain' },
      back: {
        first: 'Start', prev: 'Back', next: 'Next', step: (k, n) => 'Step ' + k + ' of ' + n, keys: '← → — the neighbouring step',
        s0: 'The forward pass: every quantity has its value. The backward pass goes against the arrows and starts from the loss.',
        sL: '$\\bar L = \\dfrac{\\partial L}{\\partial L} = 1$ — this is where the backward pass starts.',
        sK: (list) => 'The accumulated ones for ' + list + ': each is a sum over the arrows that leave it, $\\bar q = \\sum_c \\bar c\\cdot\\dfrac{\\partial c}{\\partial q}$. All $\\bar c$ are already known from the previous steps.',
        yNote: 'The correct answer $y$ is data: its accumulated derivative can be computed, but training does not change it.',
        xNote: 'The inputs $x$ are data too: $\\bar x$ shows how the loss responds to the input, but training does not change the inputs — only $W$ and $\\mathbf b$ change.',
        fin: 'The last accumulated ones are the gradient with respect to the parameters. They are exactly $\\partial L/\\partial W$ and $\\partial L/\\partial \\mathbf b$ from the steps of the problem, and the accumulated ones for $z$ are the layer errors: $\\bar z^{[l]} = \\delta^{[l]}$.',
      },
    },
    uz: {
      title: 'Nimani nima bo‘yicha: tarmoqning istalgan kattaligidan istalgan boshqasi bo‘yicha hosila',
      hint: 'Tarmoqning har bir kattaligi — sxema tuguni, strelkalar esa formulalardan olinadi: $z_i = \\sum_j w_{ij}a_j + b_i$ formulasi $w_{ij}, a_j, b_i \\to z_i$ strelkalarini beradi. Vazn — $a_j \\to z_i$ strelkasidagi nuqta, siljish — $z_i$ yonidagi $b$ belgisi. Ustki $T$ va ostki $B$ kattalikni tanlang: trenajyor $B$ dan $T$ ga barcha yo‘llarni topadi, har bir yo‘l bo‘ylab mahalliy hosilalarni ko‘paytiradi va yo‘llar hissalarini qo‘shadi.',
      link: '«Nimani nima bo‘yicha differensiallash» maqolasi',
      iter: 'O‘qitish qadami',
      view: 'Ko‘rish', views: { pair: '«Ustki — ostki» juftligi', back: 'Teskari o‘tish' },
      pick: 'Sxemada bosish tanlaydi', picks: { top: 'ustkisini', bot: 'ostkisini' },
      reset: 'Qaytarish',
      aria: 'Tarmoq kattaliklari sxemasi: formulalardan strelkalar',
      leg: { top: 'ustki', bot: 'ostki', anc: 'ustkisi ularga bog‘liq', path: 'ostkidan ustkiga yo‘llar', off: 'ustkisiga ta’sir qilmaydi', dot: 'vazn', now: 'shu qadamda hisoblanadi', done: 'allaqachon hisoblangan' },
      grp: { in: 'Kirish', layer: (l, out) => (out ? 'Chiqish qatlami' : l + '-qatlam'), y: 'Javob', L: 'Yo‘qotish' },
      topIs: 'Ustki', botIs: 'Ostki',
      kindLong: {
        input: 'ma’lumot: bu kattalikka birorta strelka kirmaydi',
        param: 'parametr: berilgan kattalik, uni o‘qitish o‘zgartiradi',
        mid: 'oraliq: o‘z formulasi bo‘yicha hisoblanadi',
        out: 'natija: yo‘qotish, undan keyin hech narsa hisoblanmaydi',
      },
      kinds: { input: 'ma’lumot', param: 'parametr', mid: 'oraliq', out: 'natija' },
      canBelow: (n) => 'Ostkiga qo‘yish mumkin (' + n + '):',
      zeroBelow: (n) => 'Yo‘l yo‘q, hosila 0 ga teng (' + n + ')',
      pickBot: 'Ostki kattalikni tanlang — sxemada yoki yuqoridagi ro‘yxatda.',
      kindOf: {
        self: 'Kattalik o‘zi bo‘yicha: hosila $1$ ga teng.',
        leafTop: 'Ustkida berilgan kattalik turibdi: u hech narsaga bog‘liq emas, shuning uchun uning boshqa istalgan kattalik bo‘yicha hosilasi $0$ ga teng. Ustkiga oraliq kattalikni yoki $L$ yo‘qotishni qo‘ying.',
        local: 'Mahalliy hosila: ostki kattalik ustkisining formulasiga to‘g‘ridan-to‘g‘ri kiradi — bitta strelka.',
        localAcc: 'Bir vaqtda mahalliy va yig‘ilgan: ostki kattalik yo‘qotish formulasiga to‘g‘ridan-to‘g‘ri kiradi.',
        acc: 'Yig‘ilgan hosila $\\bar B = \\partial L/\\partial B$: ustkida natija, yo‘l esa bitta strelkadan uzun.',
        chain: 'Qisman zanjir: ustkida natija emas, oraliq kattalik, yo‘l esa bitta strelkadan uzun.',
      },
      paths: (n) => (n === 1 ? 'Yo‘l bitta: uning bo‘ylab mahalliy hosilalar ko‘paytiriladi.' : 'Yo‘llar: ' + n + ' ta. Har birining bo‘ylab mahalliy hosilalar ko‘paytiriladi, yo‘llar hissalari esa qo‘shiladi.'),
      more: (k) => 'yana ' + k + ' ta',
      zero: {
        after: (T, B) => 'Yo‘l yo‘q: ' + B + ' kattaligi ' + T + ' dan keyin hisoblanadi. Strelkalar faqat oldinga yuradi: ' + T + ' hisoblanganda ' + B + ' hali yo‘q.',
        apart: (T, B, list) => 'Yo‘l yo‘q: ' + B + ' kattaligi ' + T + ' formulasiga na to‘g‘ridan-to‘g‘ri, na oraliq kattaliklar orqali kiradi' + (list ? ' — u ' + list + ' ga kiradi.' : '.'),
        factors: (n) => (n === 1 ? 'Yo‘l bor, lekin hosila $0$ ga teng: unda nol ko‘paytuvchi bor.' : 'Yo‘llar bor, lekin hosila $0$ ga teng: har bir yo‘lda nol ko‘paytuvchi bor.'),
        relu: (z, v) => '$\\operatorname{ReLU}\'(' + z + ') = 0$: neyron o‘chiq ($' + z + ' = ' + v + ' \\le 0$), xato u orqali o‘tmaydi.',
        input: (z, w, a) => '$\\dfrac{\\partial ' + z + '}{\\partial ' + w + '} = ' + a + ' = 0$: vazn ko‘paytiriladigan son nolga teng.',
        weight: (z, a, w) => '$\\dfrac{\\partial ' + z + '}{\\partial ' + a + '} = ' + w + ' = 0$: vazn nolga teng, bu strelka bo‘ylab signal o‘tmaydi.',
        fit: (q, h, y, v) => '$\\dfrac{\\partial L}{\\partial ' + q + '} = 0$: chiqish to‘g‘ri javob bilan bir xil, $' + h + ' = ' + y + ' = ' + v + '$.',
        ce0: (h, y) => '$\\dfrac{\\partial L}{\\partial ' + h + '} = -\\dfrac{' + y + '}{' + h + '} = 0$, chunki $' + y + ' = 0$: $L = -\\sum_k y_k \\ln \\hat y_k$ kross-entropiyada faqat to‘g‘ri sinf qo‘shiluvchisi qoladi, $\\ln ' + h + '$ esa nolga ko‘paytiriladi. Softmax kirishlari esa yo‘qotishga ta’sir qiladi: softmax orqali ular to‘g‘ri sinf chiqishini ham o‘zgartiradi.',
        other: (f) => 'Mahalliy hosila $' + f + ' = 0$.',
        cancel: 'Yo‘llar hissalarining hammasi ham nol emas, lekin yig‘indida ular bir-birini yo‘qotadi.',
        shift: (B, zs) => 'Yo‘llar hissalarining hammasi ham nol emas, lekin yig‘indida ular bir-birini yo‘qotadi: ' + B + ' softmaxning barcha kirishlarini — ' + zs + ' — bir xil miqdorga siljitadi, barcha kirishlar bir xil siljiganda esa softmax o‘zgarmaydi.',
      },
      via: (B) => 'Qisqaroq — ' + B + ' to‘g‘ridan-to‘g‘ri kiradigan kattaliklar orqali: ustkisining ularning har biri bo‘yicha hosilasini biz allaqachon bilamiz.',
      nudge: (h) => 'Siljitish bilan tekshiruv: ostki kattalikni $\\pm h$ ga siljitamiz, $h = ' + h + '$, qolgan berilganlar avvalgidek, va ustkisini qayta hisoblaymiz.',
      nudgeOk: 'Yo‘llar bo‘yicha yig‘indi bilan mos keladi.',
      nudgeBad: 'Yo‘llar bo‘yicha yig‘indidan farq qiladi — bu nuqtada hosila aniqlanmagan.',
      pinned: 'Ostki kattalik — oraliq: uni yangi qiymatga «mahkamlaymiz», o‘zi bog‘liq bo‘lgan kattaliklarga tegmaymiz.',
      closed: (list) => 'Sonlar yashirilgan: ular siz hali yechmagan qadamlar javobini ochadi — ' + list + '.',
      show: 'Sonlarni ko‘rsatish', showWarn: 'Bu qadamlar ko‘rib olingan deb belgilanadi (bitta yulduz kam).',
      table: (T, n) => T + ' ning undan pastdagi kattaliklar bo‘yicha barcha hosilalari (' + n + ')',
      thB: 'Hosila', thV: 'Qiymat', thK: 'Turi',
      short: { local: 'mahalliy', localAcc: 'mahalliy, yig‘ilgan', acc: 'yig‘ilgan', chain: 'qisman zanjir' },
      back: {
        first: 'Boshiga', prev: 'Orqaga', next: 'Oldinga', step: (k, n) => n + ' qadamdan ' + k + '-qadam', keys: '← → — qo‘shni qadam',
        s0: 'To‘g‘ri o‘tish: har bir kattalikning o‘z qiymati bor. Teskari o‘tish strelkalarga qarshi yuradi va yo‘qotishdan boshlanadi.',
        sL: '$\\bar L = \\dfrac{\\partial L}{\\partial L} = 1$ — teskari o‘tish shundan boshlanadi.',
        sK: (list) => list + ' uchun yig‘ilgan hosilalar: har biri undan chiqadigan strelkalar bo‘yicha yig‘indi, $\\bar q = \\sum_c \\bar c\\cdot\\dfrac{\\partial c}{\\partial q}$. Barcha $\\bar c$ oldingi qadamlardan ma’lum.',
        yNote: '$y$ to‘g‘ri javob — ma’lumot: uning yig‘ilgan hosilasini hisoblash mumkin, lekin o‘qitish uni o‘zgartirmaydi.',
        xNote: '$x$ kirishlar ham ma’lumot: $\\bar x$ yo‘qotish kirishga qanday javob berishini ko‘rsatadi, lekin o‘qitish kirishlarni o‘zgartirmaydi — faqat $W$ va $\\mathbf b$ o‘zgaradi.',
        fin: 'Oxirgi yig‘ilgan hosilalar — parametrlar bo‘yicha gradiyent. Ular aynan masala qadamlaridagi $\\partial L/\\partial W$ va $\\partial L/\\partial \\mathbf b$, $z$ uchun yig‘ilgan hosilalar esa qatlam xatolari: $\\bar z^{[l]} = \\delta^{[l]}$.',
      },
    },
  };

  /* =================================================================================
   * Схема величин сети
   * ================================================================================= */
  const sigm = (u) => 1 / (1 + Math.exp(-u));
  const ACTF = { id: (z) => z, relu: (z) => (z > 0 ? z : 0), sig: sigm, tanh: Math.tanh };
  const ACTD = { id: () => 1, relu: (z) => (z > 0 ? 1 : 0), sig: (z, a) => a * (1 - a), tanh: (z, a) => 1 - a * a };
  const SUBD = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (s) => String(s).replace(/[0-9]/g, (c) => SUBD[+c]);

  /** Величины итерации t задачи p: узлы схемы с формулами и локальными производными. */
  function model(p, t = 0) {
    if (ADAPT[p.kind]) return ADAPT[p.kind].model(p, t);
    const A = arch();
    const s = p.dense;
    const N = A.names(s);
    const { Ln, n0, nL } = N;
    const r = A.runOf(s, t)[t];
    const net = r.net;
    const act = (l) => s.acts[l - 1];
    const lin = (l) => act(l) === 'id';
    const nodes = [];
    const BY = {};
    const add = (n) => {
      n.k = nodes.length;
      nodes.push(n);
      BY[n.id] = n;
      return n;
    };
    const ts = t ? '(' + t + ')' : '';
    const aId = (l, i) => (l === 0 ? 'x' + i : lin(l) ? 'z' + l + '_' + i : 'a' + l + '_' + i);
    const wId = (l, i, j) => 'W' + l + '_' + i + j;
    const bId = (l, i) => 'b' + l + '_' + i;
    const fwKey = (l) => 'f' + l + '_' + t;
    const upKey = (l) => (t > 0 ? 'u' + l + '_' + (t - 1) : null);
    // накопленная ∂L/∂· — шаг ленты, который её выдаёт: выход — o, слой l < L — d, параметры — g
    const barKey = (l) => (l === Ln ? 'o_' + t : 'd' + l + '_' + t);
    for (let j = 1; j <= n0; j++) {
      add({ id: 'x' + j, kind: 'input', role: 'x', l: 0, i: j, tex: N.xT(j), v: s.x[j - 1], nm: { b: 'x', sup: '', sub: n0 > 1 ? String(j) : '' }, fw: null, bar: barKey(1), grp: 'in' });
    }
    for (let i = 1; i <= nL; i++) {
      add({ id: 'y' + i, kind: 'input', role: 'y', l: Ln, i, tex: N.yT(i), v: s.y[i - 1], nm: { b: 'y', sup: '', sub: nL > 1 ? String(i) : '' }, fw: null, bar: 'o_' + t, grp: 'y' });
    }
    for (let l = 1; l <= Ln; l++) {
      const n = s.sizes[l];
      const m = s.sizes[l - 1];
      const sup = '[' + l + ']' + ts;
      for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= m; j++) {
          add({ id: wId(l, i, j), kind: 'param', role: 'w', l, i, j, tex: N.WT(l, i, j, t), v: net.W[l - 1][i - 1][j - 1], nm: { b: 'W', sup, sub: '' + i + j }, fw: upKey(l), bar: 'g' + l + '_' + t, grp: l });
        }
      }
      for (let i = 1; i <= n; i++) add({ id: bId(l, i), kind: 'param', role: 'b', l, i, tex: N.bT(l, i, t), v: net.b[l - 1][i - 1], nm: { b: 'b', sup, sub: String(i) }, fw: upKey(l), bar: 'g' + l + '_' + t, grp: l });
      for (let i = 1; i <= n; i++) {
        const ins = [];
        const d = {};
        const dtex = {};
        for (let j = 1; j <= m; j++) {
          const w = wId(l, i, j);
          const a = aId(l - 1, j);
          ins.push(w, a);
          d[w] = (g) => g[a];
          d[a] = (g) => g[w];
          dtex[w] = N.aT(l - 1, j, t);
          dtex[a] = N.WT(l, i, j, t);
        }
        const b = bId(l, i);
        ins.push(b);
        d[b] = () => 1;
        dtex[b] = '1';
        const yh = lin(l) && l === Ln;
        add({
          id: 'z' + l + '_' + i, kind: 'mid', role: yh ? 'yh' : 'z', l, i, tex: N.zT(l, i, t), in: ins, d, dtex,
          f: (g) => {
            let sum = 0;
            for (let j = 1; j <= m; j++) sum += g[wId(l, i, j)] * g[aId(l - 1, j)];
            return sum + g[b];
          },
          nm: yh ? { b: 'ŷ', sup: ts, sub: nL > 1 ? String(i) : '' } : { b: 'z', sup, sub: String(i) },
          fw: fwKey(l), bar: barKey(l), grp: l,
        });
      }
      if (!lin(l)) {
        const A0 = act(l);
        for (let i = 1; i <= n; i++) {
          const out = l === Ln;
          const me = 'a' + l + '_' + i;
          const aT = N.aT(l, i, t);
          const zid = (k) => 'z' + l + '_' + k;
          const node = { id: me, kind: 'mid', role: out ? 'yh' : 'a', l, i, tex: aT, nm: out ? { b: 'ŷ', sup: ts, sub: nL > 1 ? String(i) : '' } : { b: 'a', sup, sub: String(i) }, fw: fwKey(l), bar: barKey(l), grp: l, act: A0 };
          if (A0 === 'softmax') {
            node.in = [];
            node.d = {};
            node.dtex = {};
            for (let k = 1; k <= n; k++) {
              node.in.push(zid(k));
              node.d[zid(k)] = (g) => g[me] * ((k === i ? 1 : 0) - g['a' + l + '_' + k]);
              node.dtex[zid(k)] = k === i ? aT + '(1 - ' + aT + ')' : '-' + aT + N.aT(l, k, t);
            }
            node.f = (g) => {
              let sum = 0;
              for (let k = 1; k <= n; k++) sum += Math.exp(g[zid(k)]);
              return Math.exp(g[zid(i)]) / sum;
            };
          } else {
            const z = zid(i);
            const zT = N.zT(l, i, t);
            node.in = [z];
            node.f = (g) => ACTF[A0](g[z]);
            node.d = { [z]: (g) => ACTD[A0](g[z], g[me]) };
            node.dtex = { [z]: A0 === 'relu' ? '[\\,' + zT + ' > 0\\,]' : A0 === 'sig' ? aT + '(1 - ' + aT + ')' : '1 - (' + aT + ')^{2}' };
          }
          add(node);
        }
      }
    }
    // потери: в L входят стрелки от выходов ŷ и от правильных ответов y
    const ys = [];
    const yh = [];
    for (let i = 1; i <= nL; i++) {
      ys.push('y' + i);
      yh.push(aId(Ln, i));
    }
    const L = { id: 'L', kind: 'out', role: 'L', l: Ln + 1, tex: N.LT(t), in: yh.concat(ys), d: {}, dtex: {}, nm: { b: 'L', sup: ts, sub: '' }, fw: 'loss_' + t, bar: null, grp: 'L' };
    const loss = s.loss;
    yh.forEach((h, k) => {
      const y = ys[k];
      const hT = BY[h].tex;
      const yT = BY[y].tex;
      if (loss === 'bce') {
        L.d[h] = (g) => (g[h] - g[y]) / (g[h] * (1 - g[h]));
        L.d[y] = (g) => Math.log((1 - g[h]) / g[h]);
        L.dtex[h] = '\\frac{' + hT + ' - ' + yT + '}{' + hT + '(1 - ' + hT + ')}';
        L.dtex[y] = '\\ln\\frac{1 - ' + hT + '}{' + hT + '}';
      } else if (loss === 'ce') {
        L.d[h] = (g) => -g[y] / g[h];
        L.d[y] = (g) => -Math.log(g[h]);
        L.dtex[h] = '-\\frac{' + yT + '}{' + hT + '}';
        L.dtex[y] = '-\\ln ' + hT;
      } else {
        L.d[h] = (g) => g[h] - g[y];
        L.d[y] = (g) => g[y] - g[h];
        L.dtex[h] = hT + ' - ' + yT;
        L.dtex[y] = '-(' + hT + ' - ' + yT + ')';
      }
    });
    L.f = (g) => {
      let sum = 0;
      yh.forEach((h, k) => {
        const a = g[h];
        const y = g[ys[k]];
        if (loss === 'bce') sum -= y * Math.log(a) + (1 - y) * Math.log(1 - a);
        else if (loss === 'ce') sum -= y * Math.log(a);
        else sum += 0.5 * (a - y) ** 2;
      });
      return sum;
    };
    add(L);
    const M = { p, t, N, Ln, nodes, BY, ids: nodes.map((n) => n.id), lin, aId, wId, bId, outs: yh, ys, sizes: s.sizes, acts: s.acts, loss, anc: {}, run: r, defBot: 'W1_11', softs: s.acts[Ln - 1] === 'softmax' ? [Array.from({ length: nL }, (_, i) => 'z' + Ln + '_' + (i + 1))] : [] };
    M.g = evaluate(M);
    return M;
  }

  const leaf = (M, id) => !M.BY[id].in;

  /** Прямой проход по схеме. over — новые значения заданных; pin — «приколотые» промежуточные. */
  function evaluate(M, over, pin) {
    const g = {};
    for (const n of M.nodes) {
      if (!n.in) g[n.id] = over && over[n.id] !== undefined ? over[n.id] : n.v;
      else g[n.id] = pin && pin[n.id] !== undefined ? pin[n.id] : n.f(g);
    }
    return g;
  }

  /** Все величины, от которых id зависит по стрелкам. */
  function ancestors(M, id) {
    if (M.anc[id]) return M.anc[id];
    const out = new Set();
    for (const q of M.BY[id].in || []) {
      out.add(q);
      ancestors(M, q).forEach((x) => out.add(x));
    }
    return (M.anc[id] = out);
  }
  const dependsOn = (M, T, B) => ancestors(M, T).has(B);

  /** Пути по стрелкам из B в T: массивы [B, …, T]; не больше max (у трансформера путей — тысячи). */
  function paths(M, B, T, max = Infinity) {
    if (B === T) return [[T]];
    const out = [];
    for (const q of M.BY[T].in || []) {
      if (out.length >= max) break;
      if (q === B || dependsOn(M, q, B)) for (const x of paths(M, B, q, max - out.length)) out.push(x.concat(T));
    }
    return out;
  }
  /** Величины на путях из B в T — без перечисления путей. */
  const between = (M, B, T) => M.ids.filter((id) => (id === B || dependsOn(M, id, B)) && (id === T || dependsOn(M, T, id)));
  /** Число путей без перечисления (для больших сетей). */
  function countPaths(M, B, T, memo = {}) {
    if (B === T) return 1;
    if (memo[T] !== undefined) return memo[T];
    let n = 0;
    for (const q of M.BY[T].in || []) if (q === B || dependsOn(M, q, B)) n += countPaths(M, B, q, memo);
    return (memo[T] = n);
  }

  /** Локальная производная ребра B → T. */
  const local = (M, T, B, g) => M.BY[T].d[B](g || M.g);

  /** Производная T по B: сумма по путям произведений локальных производных (обратным накоплением). */
  function deriv(M, T, B, g) {
    g = g || M.g;
    if (T === B) return 1;
    if (!dependsOn(M, T, B)) return 0;
    const memo = {};
    const go = (id) => {
      if (id === B) return 1;
      if (memo[id] !== undefined) return memo[id];
      let s = 0;
      for (const q of M.BY[id].in) if (q === B || dependsOn(M, q, B)) s += local(M, id, q, g) * go(q);
      return (memo[id] = s);
    };
    return go(T);
  }

  /** Вид пары: self, leafTop, none, local, localAcc, acc, chain. */
  function kind(M, T, B) {
    if (T === B) return 'self';
    if (leaf(M, T)) return 'leafTop';
    if (!dependsOn(M, T, B)) return 'none';
    const edge = M.BY[T].in.includes(B);
    if (T === 'L') return edge ? 'localAcc' : 'acc';
    return edge ? 'local' : 'chain';
  }

  /** Потребители величины: в кого из неё идут стрелки. */
  const consumers = (M, id) => M.nodes.filter((n) => n.in && n.in.includes(id)).map((n) => n.id);

  /**
   * Почему производная равна нулю: {type: after | apart, into} — пути нет; {type: factors, list} — на каждом пути
   * нулевой множитель (relu — ReLU выключен, input — вход веса 0, weight — вес 0, fit — выход совпал с ответом,
   * ce0 — в перекрёстную энтропию не входит выход неправильного класса, other); {type: cancel, shift?} — вклады
   * погасили друг друга (shift — все входы softmax сдвинулись одинаково). null — производная не ноль (или self / leafTop).
   */
  function zeroWhy(M, T, B, g) {
    g = g || M.g;
    const k = kind(M, T, B);
    if (k === 'self' || k === 'leafTop') return null;
    if (k === 'none') return dependsOn(M, B, T) ? { type: 'after' } : { type: 'apart', into: consumers(M, B) };
    if (Math.abs(deriv(M, T, B, g)) > 1e-12 * Math.max(1, Math.abs(g[T]))) return null;
    // от B идём по стрелкам с ненулевой производной; дошли до T — нулевой множитель стоит не на каждом пути
    const list = [];
    const on = new Set(between(M, B, T));
    const live = new Set([B]);
    const stop = [];
    for (const id of M.ids) {
      if (!on.has(id) || id === B) continue;
      for (const q of M.BY[id].in || []) {
        if (!live.has(q)) continue;
        if (local(M, id, q, g) === 0) stop.push([id, q]);
        else live.add(id);
      }
    }
    for (const [c, d] of live.has(T) ? [] : stop) {
      const C = M.BY[c];
      const D = M.BY[d];
      let why = 'other';
      if (C.act === 'relu') why = 'relu';
      else if (['z', 'yh', 'o'].includes(C.role) && C.in && D.kind === 'param') why = 'input';
      else if (['z', 'yh', 'o'].includes(C.role) && C.in) why = 'weight';
      else if ((C.role === 'L' || C.role === 'Lt') && D.role === 'yh') why = M.loss === 'ce' ? 'ce0' : 'fit';
      else if ((C.role === 'L' || C.role === 'Lt') && D.role === 'y' && M.loss === 'mse') why = 'fit';
      list.push({ c, d, why });
    }
    if (!live.has(T)) return { type: 'factors', list };
    return shiftWhy(M, T, B, g) ? { type: 'cancel', shift: true } : { type: 'cancel' };
  }

  /** softmax не меняется, когда все её входы сдвигаются одинаково: если B сдвигает каждый вход на одно и то же — эти входы, иначе null. */
  function shiftWhy(M, T, B, g) {
    const hit = [];
    for (const zs of M.softs || []) {
      if (!dependsOn(M, T, zs[0])) continue;
      if (zs.includes(B)) return null;
      const ds = zs.map((z) => deriv(M, z, B, g));
      if (!ds.every((x) => Math.abs(x - ds[0]) <= 1e-9 * Math.max(1, Math.abs(ds[0])))) return null;
      if (Math.abs(ds[0]) > 1e-12) hit.push(...zs);
    }
    return hit.length ? hit : null;
  }

  /** Шаги обратного прохода: [L], [ŷ, y], затем по слоям сверху вниз: z (у нелинейного слоя), затем W, b и a ниже. */
  function stages(M) {
    if (M.stages) return M.stages();
    const out = [['L'], M.outs.concat(M.ys)];
    for (let l = M.Ln; l >= 1; l--) {
      const n = M.sizes[l];
      const m = M.sizes[l - 1];
      if (!M.lin(l)) out.push(Array.from({ length: n }, (_, i) => 'z' + l + '_' + (i + 1)));
      const st = [];
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) st.push(M.wId(l, i, j));
      for (let i = 1; i <= n; i++) st.push(M.bId(l, i));
      for (let j = 1; j <= m; j++) st.push(M.aId(l - 1, j));
      out.push(st);
    }
    return out;
  }
  /** Накопленные q̄ = ∂L/∂q всех величин: против стрелок, сумма по выходящим стрелкам. */
  function backward(M, g) {
    g = g || M.g;
    const bar = { L: 1 };
    for (const st of stages(M).slice(1)) for (const id of st) bar[id] = consumers(M, id).reduce((s, c) => s + bar[c] * local(M, c, id, g), 0);
    return bar;
  }

  /** Проверка сдвигом: (T(B + h) − T(B − h)) / 2h; промежуточная B «приколота». */
  function nudge(M, T, B, g) {
    g = g || M.g;
    const v = g[B];
    const h = 1e-4 * Math.max(1, Math.abs(v));
    const at = (x) => (leaf(M, B) ? evaluate(M, { [B]: x }) : evaluate(M, null, { [B]: x }))[T];
    const tp = at(v + h);
    const tm = at(v - h);
    return { h, tp, tm, q: (tp - tm) / (2 * h) };
  }

  /** Ключи шагов ленты, чьи ответы выдают числа пары (значения на путях, а для L сверху — ещё накопленные на путях). */
  function pairKeys(M, T, B) {
    const ks = new Set();
    const addFw = (id) => { if (M.BY[id].fw) ks.add(M.BY[id].fw); };
    addFw(T);
    addFw(B);
    if (dependsOn(M, T, B)) {
      const on = between(M, B, T);
      for (const id of on) {
        addFw(id);
        for (const q of M.BY[id].in || []) addFw(q);
      }
      // сверху потери: панель «через соседей» показывает накопленные величин на путях — их шаги тоже
      if (T === 'L') for (const id of on) if (M.BY[id].bar) ks.add(M.BY[id].bar);
    }
    return [...ks];
  }

  /* =================================================================================
   * Формулы
   * ================================================================================= */
  const dg = (x, d) => (x && Math.abs(x) < 0.01 ? Math.max(d, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : d);
  const KIT = () => (MC.nnTrainer || MC.rnnTrainer || MC.transformerTrainer || MC.embedderTrainer || MC.lossTrainer)._pure.KIT;
  const nt = (x, lang, d = 4) => KIT().ntex(x, lang, dg(x, d));
  const pn = (x, lang, d = 4) => KIT().pn(x, lang, dg(x, d));
  /** Короткое число для узла схемы. */
  function short(x, lang) {
    const a = Math.abs(x);
    const d = a >= 1000 ? 1 : a >= 100 ? 2 : a >= 1 ? 3 : dg(x, 3);
    return KIT().num(x, lang, d);
  }
  const dfr = (M, T, B) => '\\frac{\\partial ' + M.BY[T].tex + '}{\\partial ' + M.BY[B].tex + '}';
  /** Множитель в произведении: сумму или разность — в скобки. */
  function factor(x) {
    let depth = 0;
    for (let i = 0; i < x.length; i++) {
      const c = x[i];
      if (c === '(' || c === '{' || c === '[') depth++;
      else if (c === ')' || c === '}' || c === ']') depth--;
      else if ((c === '+' || c === '-') && depth === 0 && x.slice(Math.max(0, i - 5), i) !== '\\left') return '\\left(' + x + '\\right)';
    }
    return x;
  }
  /** Накопленная: черта над буквой (\hat y — над ŷ). */
  function barTexOf(tex) {
    if (tex.startsWith('\\hat y')) return '\\bar{\\hat y}' + tex.slice(6);
    const m = /^(\\(?:tilde|bar) [a-z]'?|\\(?:alpha|mu|sigma)'?|[A-Za-z])(.*)$/.exec(tex);
    return m ? '\\bar{' + m[1] + '}' + m[2] : '\\bar{' + tex + '}';
  }
  const MAXP = 6;

  /**
   * Производная T по B в TeX. show = false — без чисел (шаги не решены). Один путь из одной стрелки — формула и
   * число; несколько стрелок — по строке на путь: дроби, формулы локальных производных (до трёх путей), числа.
   */
  function pairTex(M, T, B, lang, show = true, g) {
    g = g || M.g;
    const S = STR[lang] || STR.ru;
    const head = dfr(M, T, B);
    if (T === B) return head + ' = 1';
    if (!dependsOn(M, T, B)) return head + ' = 0';
    const val = deriv(M, T, B, g);
    if (M.BY[T].in.includes(B) && countPaths(M, B, T) === 1) return head + ' = ' + M.BY[T].dtex[B] + (show ? ' = ' + nt(val, lang) : '');
    const np = countPaths(M, B, T);
    const ps = paths(M, B, T, MAXP);
    const tail = np > MAXP ? ['&\\quad + \\dots\\ \\text{(' + S.more(np - MAXP) + ')}'] : [];
    const lines = (f) => ps.map((ph, i) => (i ? '&\\quad + ' : '&= ') + ph.slice(1).map((id, k) => f(id, ph[k])).reverse().join(' \\cdot ')).concat(tail);
    let rows = [head + ' ' + lines((c, d) => dfr(M, c, d)).join(' \\\\ ')];
    if (np <= 3) rows = rows.concat(lines((c, d) => factor(M.BY[c].dtex[d])));
    if (show) rows = rows.concat(lines((c, d) => pn(local(M, c, d, g), lang)), ['&= ' + nt(val, lang)]);
    return '\\begin{aligned} ' + rows.join(' \\\\ ') + ' \\end{aligned}';
  }

  /** Через соседей сверху: ∂T/∂B = Σ ∂T/∂c · ∂c/∂B по величинам c, в которые B входит прямо (и которые ведут к T). */
  function viaTex(M, T, B, lang, show = true, g) {
    g = g || M.g;
    const cs = consumers(M, B).filter((c) => c === T || dependsOn(M, T, c));
    const left = T === 'L' ? barTexOf(M.BY[B].tex) : dfr(M, T, B);
    const up = (c) => (T === 'L' ? barTexOf(M.BY[c].tex) : dfr(M, T, c));
    const rows = [left + ' &= ' + cs.map((c) => up(c) + '\\cdot ' + dfr(M, c, B)).join(' + ')];
    rows.push('&= ' + cs.map((c) => up(c) + '\\cdot ' + factor(M.BY[c].dtex[B])).join(' + '));
    if (show) {
      rows.push('&= ' + cs.map((c) => pn(deriv(M, T, c, g), lang) + '\\cdot ' + pn(local(M, c, B, g), lang)).join(' + '));
      rows.push('&= ' + nt(deriv(M, T, B, g), lang));
    }
    return '\\begin{aligned} ' + rows.join(' \\\\ ') + ' \\end{aligned}';
  }

  /** Накопленная q̄ обратного прохода: сумма по выходящим стрелкам буквами, формулами и числами. */
  function barTex(M, id, lang, bar, show = true, g) {
    g = g || M.g;
    const me = barTexOf(M.BY[id].tex);
    if (id === 'L') return me + ' = 1';
    const cs = consumers(M, id);
    const parts = [me + ' = ' + cs.map((c) => barTexOf(M.BY[c].tex) + '\\cdot ' + factor(M.BY[c].dtex[id])).join(' + ')];
    if (show) {
      if (cs.length > 1 || bar[cs[0]] !== 1) parts.push(cs.map((c) => pn(bar[c], lang) + '\\cdot ' + pn(local(M, c, id, g), lang)).join(' + '));
      parts.push(nt(bar[id], lang));
    }
    return parts.join(' = ');
  }

  /* =================================================================================
   * Интерфейс
   * ================================================================================= */
  const NS = 'http://www.w3.org/2000/svg';
  function SV(tag, attrs, text) {
    const e = root.document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  const r1 = (x) => Math.round(x * 10) / 10;
  /** Текстовое имя величины: W[1]₁₂, ŷ₂, z[2]₁. */
  const plainName = (n) => n.nm.b + (n.nm.sup || '') + sub(n.nm.sub || '');

  /** Раскладка схемы: P[id] = {x, y, w, h, shape: box | pill | dot}. */
  function layout(M, W) {
    if (M.layout) return M.layout(W);
    const cols = [];
    const gaps = [];
    cols.push(M.ids.filter((id) => M.BY[id].role === 'x'));
    for (let l = 1; l <= M.Ln; l++) {
      gaps.push(1.7);
      cols.push(Array.from({ length: M.sizes[l] }, (_, i) => 'z' + l + '_' + (i + 1)));
      if (!M.lin(l)) {
        gaps.push(1);
        cols.push(Array.from({ length: M.sizes[l] }, (_, i) => 'a' + l + '_' + (i + 1)));
      }
    }
    gaps.push(1.6);
    cols.push(['L']);
    const R = Math.max(...cols.map((c) => c.length));
    const nY = M.ys.length;
    const P = {};
    const vert = W < 600;
    if (!vert) {
      const bw = 64;
      const bh = 40;
      const sum = gaps.reduce((a, b) => a + b, 0);
      const unit = Math.max(92, (W - 96) / sum);
      const Wd = Math.round(96 + unit * sum);
      const pitch = 86;
      const top = 64;
      let x = 48;
      cols.forEach((c, ci) => {
        if (ci) x += unit * gaps[ci - 1];
        c.forEach((id, i) => {
          const y = top + pitch * (i + 0.5 + (R - c.length) / 2);
          P[id] = { x, y, w: id === 'L' ? 56 : bw, h: bh, shape: 'box' };
        });
      });
      const L = P.L;
      // ответы y — строкой над L, правый — точно над L (правее — край рисунка)
      M.ys.forEach((id, k) => (P[id] = { x: L.x - (nY - 1 - k) * 52, y: 26, w: 46, h: 36, shape: 'box' }));
      biasPills(M, P, (z) => ({ x: z.x, y: z.y - z.h / 2 - 22, w: 30, h: 17, shape: 'pill' }));
      weightDots(M, P);
      return { W: Wd, H: Math.round(top + R * pitch + 6), P, vert };
    }
    const m = 8;
    const left = 28;
    const pitchOf = (g) => (g > 1.65 ? 116 : g >= 1.6 ? Math.max(100, 44 + nY * 46) : 80);
    let y = 34;
    cols.forEach((c, ci) => {
      if (ci) y += pitchOf(gaps[ci - 1]);
      if (c[0] === 'L') {
        const xr = W - m - 24;
        const xl = (left + m + xr - 30) / 2;
        P.L = { x: xl, y, w: 54, h: 38, shape: 'box' };
        M.ys.forEach((id, k) => (P[id] = { x: xr, y: y - (nY - 1 - k) * 46, w: 44, h: 36, shape: 'box' }));
        return;
      }
      const slot = (W - 2 * m - left) / c.length;
      const bw = Math.max(36, Math.min(62, slot - 24));
      c.forEach((id, i) => (P[id] = { x: m + left + slot * (i + 0.5), y, w: bw, h: 40, shape: 'box' }));
    });
    biasPills(M, P, (z) => ({ x: z.x - z.w / 2 - 11, y: z.y, w: 18, h: 17, shape: 'pill' }));
    weightDots(M, P);
    return { W, H: Math.round(y + 30), P, vert };
  }
  function biasPills(M, P, at) {
    for (const n of M.nodes) if (n.role === 'b') P[n.id] = at(P['z' + n.l + '_' + n.i]);
  }
  /** Вес — точка на стрелке a_j → z_i; входы одного нейрона расходятся по длине стрелки. */
  function weightDots(M, P) {
    for (const n of M.nodes) {
      if (n.role !== 'w') continue;
      const a = P[M.aId(n.l - 1, n.j)];
      const z = P['z' + n.l + '_' + n.i];
      const m = M.sizes[n.l - 1];
      const f = m > 1 ? 0.62 - 0.3 * (n.j - 1) / (m - 1) : 0.5;
      P[n.id] = { x: a.x + (z.x - a.x) * f, y: a.y + (z.y - a.y) * f, w: 0, h: 0, shape: 'dot' };
    }
  }
  /** Точка на границе прямоугольника по направлению к (tx, ty). */
  function edgePoint(p, tx, ty, pad) {
    if (p.shape === 'dot') return [p.x, p.y];
    const dx = tx - p.x;
    const dy = ty - p.y;
    const sx = Math.abs(dx) > 1e-9 ? (p.w / 2 + pad) / Math.abs(dx) : Infinity;
    const sy = Math.abs(dy) > 1e-9 ? (p.h / 2 + pad) / Math.abs(dy) : Infinity;
    const s = Math.min(sx, sy);
    return [p.x + dx * s, p.y + dy * s];
  }
  const RANK = { path: 3, on: 2, '': 1, off: 0 };
  const best = (a, b) => ((RANK[a] || 0) >= (RANK[b] || 0) ? a : b);

  let uid = 0;
  /**
   * Схема в SVG. st.node(id) → классы узла, st.edge(from, to) → класс стрелки (path | on | off | ''), st.val(id) →
   * {text, cls}, st.pick(id) — щелчок или Enter по величине (вес — по точке на стрелке).
   */
  function drawGraph(M, Lt, st, lang) {
    const S = STR[lang] || STR.ru;
    const mid = 'nn-wbw-tip-' + ++uid;
    const svg = SV('svg', { class: 'wbw-gr nn-wbw-gr' + (Lt.vert ? ' vert' : ''), viewBox: '0 0 ' + Lt.W + ' ' + Lt.H, role: 'group', 'aria-label': S.aria, width: Lt.W, height: Lt.H });
    svg.style.width = Lt.W + 'px';
    const defs = SV('defs');
    for (const c of ['', 'on', 'path', 'off']) {
      const mk = SV('marker', { id: mid + c, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
      mk.appendChild(SV('path', { d: 'M0,1 L9,5 L0,9 z', class: 'wbw-tip ' + c }));
      defs.appendChild(mk);
    }
    svg.appendChild(defs);
    const P = Lt.P;
    const edges = SV('g', { class: 'wbw-edges' });
    const line = (x1, y1, x2, y2, cls, tip) => edges.appendChild(SV('line', { x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), class: 'wbw-edge ' + cls, 'marker-end': tip ? 'url(#' + mid + cls + ')' : null }));
    // своя раскладка: готовые отрезки, у каждого — пары «откуда → куда»
    for (const g of Lt.segs || []) line(g.x1, g.y1, g.x2, g.y2, g.pairs.map(([a, b]) => st.edge(a, b) || '').reduce(best), g.tip);
    for (const n of Lt.segs ? [] : M.nodes) {
      if (!n.in) continue;
      const b = P[n.id];
      for (const q of n.in) {
        const Q = M.BY[q];
        if (Q.role === 'w') continue;
        const a = P[q];
        if (n.in.length > 1 && (n.role === 'z' || n.role === 'yh') && !n.act && Q.role !== 'b') {
          // a_j → (точка веса) → z_i: первая половина — стрелка a_j, вторая — общая для a_j и веса
          const w = M.wId(n.l, n.i, Q.i);
          const D = P[w];
          const [x1, y1] = edgePoint(a, D.x, D.y, 1);
          const [x2, y2] = edgePoint(b, D.x, D.y, 3);
          const c1 = st.edge(q, n.id) || '';
          line(x1, y1, D.x, D.y, c1, false);
          line(D.x, D.y, x2, y2, best(c1, st.edge(w, n.id) || ''), true);
          continue;
        }
        const [x1, y1] = edgePoint(a, b.x, b.y, 1);
        const [x2, y2] = edgePoint(b, a.x, a.y, 3);
        const cls = st.edge(q, n.id) || '';
        line(x1, y1, x2, y2, cls, !(Lt.vert && Q.role === 'b'));
      }
    }
    svg.appendChild(edges);
    const focusable = (g, id, label) => {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', label);
      g.setAttribute('data-id', id);
      g.addEventListener('click', () => st.pick(id));
      g.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        st.pick(id);
      });
    };
    const name = (n, x, y, cls) => {
      const el = SV('text', { x: r1(x), y: r1(y), class: cls });
      el.appendChild(SV('tspan', null, n.nm.b));
      if (n.nm.sub) el.appendChild(SV('tspan', { class: 'sub', dy: 4 }, n.nm.sub));
      if (n.nm.sup) el.appendChild(SV('tspan', { class: 'sup', dy: n.nm.sub ? -10 : -6 }, n.nm.sup));
      return el;
    };
    for (const { id, p } of Lt.inst || M.nodes.map((x) => ({ id: x.id, p: P[x.id] }))) {
      const n = M.BY[id];
      const cls = st.node(n.id) || '';
      const v = st.val(n.id);
      const label = plainName(n) + (v && v.text ? ' = ' + v.text : '');
      if (p.shape === 'dot') {
        const g = SV('g', { class: 'nn-wbw-w ' + cls });
        g.appendChild(SV('title', null, label));
        g.appendChild(SV('circle', { class: 'nn-wbw-hit', cx: r1(p.x), cy: r1(p.y), r: 10 }));
        g.appendChild(SV('circle', { class: 'nn-wbw-dot', cx: r1(p.x), cy: r1(p.y), r: 4.5 }));
        focusable(g, n.id, label);
        svg.appendChild(g);
        continue;
      }
      const g = SV('g', { class: 'wbw-node k-' + n.kind + (p.shape === 'pill' ? ' nn-wbw-pill' : '') + ' ' + cls });
      g.appendChild(SV('title', null, label));
      g.appendChild(SV('rect', { x: r1(p.x - p.w / 2), y: r1(p.y - p.h / 2), width: r1(p.w), height: r1(p.h), rx: p.shape === 'pill' ? 8 : 4 }));
      if (p.shape === 'pill') {
        const t = SV('text', { x: r1(p.x - 2), y: r1(p.y + 4), class: 'wbw-name nn-wbw-bn' });
        t.appendChild(SV('tspan', null, n.nm.b));
        t.appendChild(SV('tspan', { class: 'sub', dy: 3 }, n.nm.sub));
        g.appendChild(t);
      } else {
        g.appendChild(name(n, p.x - (n.nm.sup ? 6 : 0), v ? p.y - 2 : p.y + 5, 'wbw-name'));
        if (v) g.appendChild(SV('text', { x: r1(p.x), y: r1(p.y + 14), class: 'wbw-val ' + (v.cls || '') }, v.text));
      }
      focusable(g, n.id, label);
      svg.appendChild(g);
    }
    return svg;
  }

  function mount(p, o = {}) {
    const ad = ADAPT[p.kind];
    if ((!ad && (!arch() || p.kind !== 'dense')) || o.exam || !root.document) return null;
    const lang = o.lang || MC.lang || 'ru';
    let S = STR[lang] || STR.ru;
    const own = ad && ad.text(lang);
    if (own) S = Object.assign({}, S, { hint: own.hint, back: Object.assign({}, S.back, { xNote: own.xNote, fin: own.fin }) });
    const G = o.G || MC.nnTrainer._pure;
    const H = (...a) => MC.h(...a);
    const pref = Object.assign({ open: false }, MC.storage.get('nn-wbw', {}) || {});
    const ui = { t: 0, top: 'L', bot: model(p, 0).defBot, mode: 'bot', view: 'pair', k: 0 };
    const el = H('details', { class: 'nn-sheet nn-wbw' });
    if (pref.open) el.open = true;
    const sum = H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, S.title));
    const intro = H('div', { class: 'nn-wbw-intro' });
    const bar = H('div', { class: 'nn-sheet-bar' });
    const wrap = H('div', { class: 'nn-wbw-wrap' });
    const legend = H('div', { class: 'wbw-legend' });
    const panel = H('div', { class: 'wbw-panel nn-wbw-panel', 'aria-live': 'polite' });
    const box = H('div', { class: 'nn-wbw-box', tabindex: '-1' }, wrap, legend, panel);
    el.append(sum, H('div', { class: 'nn-sheet-in' }, intro, bar, box));
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      MC.storage.set('nn-wbw', pref);
      if (el.open) render();
    });
    const tx = (src, disp) => MC.math.tex(src, !!disp);
    const rich = (tag, cls, text) => {
      const e = H(tag, { class: cls }, text);
      MC.math.render(e);
      return e;
    };
    const eqEl = (src, cls) => H('div', { class: 'wbw-eq' + (cls ? ' ' + cls : '') }, tx(src, true));
    {
      const r = MC.page && MC.page.rootPath ? MC.page.rootPath() : '../../';
      const art = MC.course && MC.course.article && MC.course.article('what-by-what') ? H('a', { class: 'nn-wbw-link', href: MC.course.articleHref('what-by-what', r, lang) }, S.link) : null;
      intro.append(rich('p', 'nn-sheet-hint tr-note-small', S.hint), art);
    }
    const U = () => Math.max(1, G.updatesOf(p));
    const openFn = () => {
      const keys = new Set(G.plan(p, o.mode || 'guided', lang).map((x) => x.key));
      const titles = {};
      G.plan(p, o.mode || 'guided', lang).forEach((x) => (titles[x.key] = x.title || x.key));
      const st = G.stOf(p);
      const open = (k) => !k || !keys.has(k) || !!st.ok[k] || !!(st.seen && st.seen[k]);
      return { open, titles };
    };
    const seg = (label, keys, names, cur, on) => {
      const b = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': label }, keys.map((k) => {
        const x = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur) }, names[k] != null ? names[k] : String(k));
        x.addEventListener('click', () => on(k));
        return x;
      }));
      return H('div', { class: 'nn-sheet-ctl' }, H('span', { class: 'tr-label' }, label), b);
    };
    const chip = (M, id, cls, on) => {
      const b = H('button', { type: 'button', class: 'wbw-chip ' + (cls || ''), title: plainName(M.BY[id]) }, tx(M.BY[id].tex));
      b.addEventListener('click', () => on(id));
      return b;
    };
    const grpName = (M, gk) => (own ? own.grpName(gk) : gk === 'in' ? S.grp.in : gk === 'y' ? S.grp.y : gk === 'L' ? S.grp.L : S.grp.layer(gk, gk === M.Ln));
    /** Значки по группам: вход, слои, ответ, потери. */
    const chipGroups = (M, ids, cls, on) => {
      const by = new Map();
      ids.forEach((id) => {
        const gk = M.BY[id].grp;
        if (!by.has(gk)) by.set(gk, []);
        by.get(gk).push(id);
      });
      return [...by].map(([gk, list]) => H('div', { class: 'wbw-chips nn-wbw-grp' }, H('span', null, grpName(M, gk) + ':'), ...list.map((id) => chip(M, id, typeof cls === 'function' ? cls(id) : cls, on))));
    };
    const listTex = (M, ids) => ids.map((id) => '$' + M.BY[id].tex + '$').join(', ');
    const shutNote = (keys, titles) => {
      const list = keys.map((k) => '«' + titles[k] + '»').join(', ');
      const btn = H('button', { type: 'button', class: 'tr-step quiet' }, S.show);
      btn.addEventListener('click', () => {
        if (o.reveal) o.reveal(keys);
        render();
      });
      return H('div', { class: 'nn-wbw-shut' }, rich('p', 'wbw-kind', S.closed(list)), H('div', { class: 'nn-wbw-shut-b' }, btn, H('span', { class: 'tr-note-small' }, S.showWarn)));
    };

    function pick(id) {
      const M = model(p, ui.t);
      if (ui.view === 'back') {
        ui.view = 'pair';
        ui.k = 0;
      }
      if (ui.mode === 'top' || id === ui.top) {
        ui.top = id;
        if (!leaf(M, id)) {
          if (ui.bot && !dependsOn(M, id, ui.bot)) ui.bot = null;
          ui.mode = 'bot';
        } else ui.bot = null;
      } else ui.bot = id;
      render(id);
    }

    function render(focusId) {
      if (!el.open) return;
      if (ui.t >= U()) ui.t = 0;
      const M = model(p, ui.t);
      if (!M.BY[ui.top]) ui.top = 'L';
      if (ui.bot && !M.BY[ui.bot]) ui.bot = null;
      const { open, titles } = openFn();
      const val = (id) => {
        const n = M.BY[id];
        return open(n.fw) ? short(M.g[id], lang) : '?';
      };
      // панель управления
      const ctl = [];
      if (U() > 1) ctl.push(seg(S.iter, Array.from({ length: U() }, (_, k) => k), Object.fromEntries(Array.from({ length: U() }, (_, k) => [k, (ad ? 'n = ' : 't = ') + k])), ui.t, (k) => { ui.t = k; render(); }));
      ctl.push(seg(S.view, ['pair', 'back'], S.views, ui.view, (v) => { ui.view = v; ui.k = 0; render(); }));
      if (ui.view === 'pair') ctl.push(seg(S.pick, ['top', 'bot'], S.picks, ui.mode, (v) => { ui.mode = v; render(); }));
      bar.replaceChildren(...ctl);

      const width = Math.max(260, Math.round(box.clientWidth || el.clientWidth || 720));
      const Lt = layout(M, width);
      if (ui.view === 'pair') renderPair(M, Lt, open, titles, val);
      else renderBack(M, Lt, open, titles, val);
      if (focusId) {
        const f = wrap.querySelector('[data-id="' + focusId + '"]');
        if (f && root.document.activeElement && root.document.activeElement.closest && root.document.activeElement.closest('.nn-wbw')) f.focus({ preventScroll: true });
      }
    }

    function renderPair(M, Lt, open, titles, val) {
      const T = ui.top;
      const B = ui.bot;
      const anc = ancestors(M, T);
      const onPath = (n) => B && B !== T && dependsOn(M, T, B) && (n === B || (dependsOn(M, n, B) && (n === T || dependsOn(M, T, n))));
      wrap.replaceChildren(drawGraph(M, Lt, {
        node: (id) => [id === T ? 'top' : id === B ? 'bot' : anc.has(id) ? 'anc' : 'off', onPath(id) && id !== T && id !== B ? 'path' : ''].join(' '),
        edge: (a, b) => (onPath(a) && onPath(b) ? 'path' : (anc.has(a) || a === T) && (anc.has(b) || b === T) ? 'on' : 'off'),
        val: (id) => (M.BY[id].role === 'b' || M.BY[id].role === 'w' ? { text: val(id) } : { text: val(id), cls: val(id) === '?' ? 'unk' : '' }),
        pick,
      }, lang));
      legend.replaceChildren(...[['top', S.leg.top], ['bot', S.leg.bot], ['anc', S.leg.anc], ['path', S.leg.path], ['off', S.leg.off], ['dot', S.leg.dot]].map(([c, t]) => H('span', null, H('i', { class: 'sw ' + c }), t)));
      const Tn = M.BY[T];
      const out = [];
      const tv = open(Tn.fw) ? ' = ' + nt(M.g[T], lang) : '';
      out.push(H('p', { class: 'wbw-top' }, H('b', null, S.topIs + ': '), tx(Tn.tex + tv), ' — ' + S.kindLong[Tn.kind] + '.'));
      if (leaf(M, T)) out.push(rich('p', 'wbw-kind', S.kindOf.leafTop));
      else {
        const can = M.ids.filter((id) => anc.has(id));
        const zero = M.ids.filter((id) => id !== T && !anc.has(id));
        out.push(H('div', { class: 'nn-wbw-can' }, H('p', { class: 'nn-wbw-ch' }, S.canBelow(can.length)), ...chipGroups(M, can, (id) => (id === B ? 'on' : ''), (x) => { ui.bot = x; render(); })));
        if (zero.length) {
          const det = H('details', { class: 'nn-wbw-zero' }, H('summary', null, S.zeroBelow(zero.length)), H('div', { class: 'wbw-chips off' }, ...chipGroups(M, zero, (id) => (id === B ? 'on' : ''), (x) => { ui.bot = x; render(); })));
          if (B && zero.includes(B)) det.open = true;
          out.push(det);
        }
      }
      if (!leaf(M, T) && !B) out.push(H('p', { class: 'wbw-kind' }, S.pickBot));
      if (B && !leaf(M, T)) {
        const k = kind(M, T, B);
        const need = pairKeys(M, T, B).filter((x) => !open(x));
        const show = !need.length;
        const Bt = '$' + M.BY[B].tex + '$';
        const Tt = '$' + Tn.tex + '$';
        const pb = H('div', { class: 'wbw-pair' }, H('p', null, H('b', null, S.botIs + ': '), tx(M.BY[B].tex), ' — ' + S.kinds[M.BY[B].kind] + '.'));
        pb.append(eqEl(pairTex(M, T, B, lang, show)));
        if (k !== 'none' && k !== 'self') {
          const np = countPaths(M, B, T);
          // в «накопленной» — имя самой нижней вместо общего B
          const kt = S.kindOf[k].split('\\bar B = \\partial L/\\partial B').join(barTexOf(M.BY[B].tex) + ' = \\partial L/\\partial ' + M.BY[B].tex);
          pb.append(rich('p', 'wbw-kind', kt + ' ' + S.paths(np)));
          if (np > 1) pb.append(rich('p', 'wbw-kind', S.via(Bt)), eqEl(viaTex(M, T, B, lang, show)));
        } else if (k === 'self') pb.append(rich('p', 'wbw-kind', S.kindOf.self));
        const z = show || k === 'none' ? zeroWhy(M, T, B) : null;
        if (z) {
          if (z.type === 'after') pb.append(rich('p', 'wbw-kind', S.zero.after(Tt, Bt)));
          else if (z.type === 'apart') pb.append(rich('p', 'wbw-kind', S.zero.apart(Tt, Bt, z.into.length ? listTex(M, z.into) : '')));
          else if (z.type === 'cancel') pb.append(rich('p', 'wbw-kind', z.shift ? S.zero.shift(Bt, listTex(M, shiftWhy(M, T, B, M.g))) : S.zero.cancel));
          else {
            const items = z.list.map((f) => {
              const C = M.BY[f.c];
              const D = M.BY[f.d];
              if (f.why === 'relu') return S.zero.relu(D.tex, nt(M.g[f.d], lang));
              if (f.why === 'input') return S.zero.input(C.tex, D.tex, C.dtex[f.d]);
              if (f.why === 'weight') return S.zero.weight(C.tex, D.tex, C.dtex[f.d]);
              if (f.why === 'fit') {
                const k = D.role === 'y' ? M.ys.indexOf(f.d) : M.outs.indexOf(f.d);
                return S.zero.fit(D.tex, M.BY[M.outs[k]].tex, M.BY[M.ys[k]].tex, nt(M.g[M.ys[k]], lang));
              }
              if (f.why === 'ce0') return S.zero.ce0(D.tex, M.BY[M.ys[M.outs.indexOf(f.d)]].tex);
              return S.zero.other(dfr(M, f.c, f.d));
            });
            pb.append(rich('p', 'wbw-kind', S.zero.factors(countPaths(M, B, T))), H('ul', { class: 'nn-wbw-why' }, items.map((x) => rich('li', null, x))));
          }
        }
        if (show && k !== 'self' && k !== 'none') {
          const v = deriv(M, T, B);
          const c = nudge(M, T, B);
          const ok = Math.abs(c.q - v) <= 1e-4 * Math.max(1, Math.abs(v));
          pb.append(rich('p', 'wbw-nudge', S.nudge(nt(c.h, lang, 6))));
          const Bx = M.BY[B].tex;
          pb.append(eqEl('\\frac{' + Tn.tex + '\\big|_{' + Bx + ' + h} - ' + Tn.tex + '\\big|_{' + Bx + ' - h}}{2h} = \\frac{' + nt(c.tp, lang, 8) + ' - ' + pn(c.tm, lang, 8) + '}{' + nt(2 * c.h, lang, 6) + '} \\approx ' + nt(c.q, lang)));
          pb.append(H('p', { class: 'wbw-kind' }, (ok ? S.nudgeOk : S.nudgeBad) + (leaf(M, B) ? '' : ' ' + S.pinned)));
        }
        if (!show) pb.append(shutNote(need, titles));
        out.push(pb);
      }
      if (!leaf(M, T)) {
        const ids = M.ids.filter((id) => anc.has(id));
        const shutAll = new Set();
        const rows = ids.map((id) => {
          const need = pairKeys(M, T, id).filter((x) => !open(x));
          need.forEach((x) => shutAll.add(x));
          const tr = H('tr', { class: id === B ? 'on' : null }, H('td', null, tx(dfr(M, T, id))), H('td', { class: 'num' }, need.length ? '?' : short(deriv(M, T, id), lang)), H('td', null, S.short[kind(M, T, id)]));
          tr.addEventListener('click', () => { ui.bot = id; render(); });
          return tr;
        });
        const det = H('details', { class: 'wbw-all' }, rich('summary', null, S.table('$' + Tn.tex + '$', rows.length)),
          H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, H('tr', null, H('th', null, S.thB), H('th', null, S.thV), H('th', null, S.thK))), H('tbody', null, rows))));
        if (ui.allOpen) det.open = true;
        det.addEventListener('toggle', () => { ui.allOpen = det.open; });
        out.push(det);
      }
      panel.replaceChildren(...out);
    }

    function renderBack(M, Lt, open, titles, val) {
      const SG = stages(M);
      const n = SG.length + 2; // 0 — прямой проход, 1…S — шаги обратного, S + 1 — градиент
      ui.k = Math.max(0, Math.min(n - 1, ui.k));
      const k = ui.k;
      const bars = backward(M);
      const doneAt = {};
      SG.forEach((s, i) => s.forEach((id) => (doneAt[id] = i + 1)));
      const now = k >= 1 && k <= SG.length ? SG[k - 1] : [];
      // числа шага: значения прямого прохода и накопленные этого и прошлых шагов
      const keysTo = new Set();
      M.nodes.forEach((x) => { if (x.fw) keysTo.add(x.fw); });
      SG.slice(0, Math.min(k, SG.length)).forEach((s) => s.forEach((id) => { if (M.BY[id].bar) keysTo.add(M.BY[id].bar); }));
      const need = [...keysTo].filter((x) => !open(x));
      const show = !need.length;
      const barOpen = (id) => !M.BY[id].bar || open(M.BY[id].bar);
      wrap.replaceChildren(drawGraph(M, Lt, {
        node: (id) => (now.includes(id) ? 'now' : doneAt[id] && doneAt[id] < k ? 'done' : '') + (M.BY[id].role === 'y' && doneAt[id] <= k ? ' grey' : '') + (k === n - 1 && M.BY[id].kind === 'param' ? ' top' : ''),
        edge: (a, b) => (now.includes(a) && doneAt[b] < k ? 'path' : doneAt[a] && doneAt[a] <= k && doneAt[b] && doneAt[b] <= k ? 'on' : ''),
        val: (id) => (k === 0 || !doneAt[id] || doneAt[id] > k ? { text: val(id), cls: val(id) === '?' ? 'unk' : '' } : { text: '∂ ' + (barOpen(id) ? short(bars[id], lang) : '?'), cls: 'adj' }),
        pick,
      }, lang));
      legend.replaceChildren(...[['now', S.leg.now], ['done', S.leg.done], ['dot', S.leg.dot]].map(([c, t]) => H('span', null, H('i', { class: 'sw ' + c }), t)));
      const B2 = S.back;
      const counter = H('span', { class: 'wbw-step' }, B2.step(k + 1, n));
      const btn = (t, to, dis) => {
        const b = H('button', { type: 'button', class: 'tr-step quiet' }, t);
        b.disabled = dis;
        b.addEventListener('click', () => { ui.k = to; render(); box.focus({ preventScroll: true }); });
        return b;
      };
      const out = [H('div', { class: 'wbw-nav' }, btn('⏮ ' + B2.first, 0, k === 0), btn('← ' + B2.prev, k - 1, k === 0), btn(B2.next + ' →', k + 1, k === n - 1), counter, H('span', { class: 'tr-note-small' }, B2.keys))];
      if (k === 0) out.push(rich('p', null, B2.s0));
      else if (k === 1) out.push(rich('p', null, B2.sL));
      else if (k < n - 1) {
        out.push(rich('p', null, B2.sK(listTex(M, now))));
        out.push(H('div', { class: 'wbw-eqs' }, now.map((id) => eqEl(barTex(M, id, lang, bars, show && barOpen(id)), M.BY[id].role === 'y' ? 'grey' : ''))));
        if (now.some((id) => M.BY[id].role === 'y')) out.push(rich('p', 'wbw-kind', B2.yNote));
        if (now.some((id) => ['x', 'h0', 'e', 'p', 'c'].includes(M.BY[id].role))) out.push(rich('p', 'wbw-kind', B2.xNote));
      } else {
        out.push(rich('p', null, B2.fin));
        const N = M.N;
        const t = M.t;
        const rows = M.final ? M.final(bars, (x) => (show ? nt(x, lang) : '?')) : [];
        for (let l = 1; !M.final && l <= M.Ln; l++) {
          const W = Array.from({ length: M.sizes[l] }, (_, i) => Array.from({ length: M.sizes[l - 1] }, (_, j) => (show ? nt(bars[M.wId(l, i + 1, j + 1)], lang) : '?')));
          const b = Array.from({ length: M.sizes[l] }, (_, i) => (show ? nt(bars[M.bId(l, i + 1)], lang) : '?'));
          rows.push('\\frac{\\partial ' + N.LT(t) + '}{\\partial ' + N.WV(l, t) + '} = \\begin{bmatrix}' + W.map((r) => r.join(' & ')).join(' \\\\ ') + '\\end{bmatrix}, \\quad \\frac{\\partial ' + N.LT(t) + '}{\\partial ' + N.bV(l, t) + '} = \\begin{bmatrix}' + b.join(' \\\\ ') + '\\end{bmatrix}');
        }
        out.push(H('div', { class: 'wbw-eqs' }, rows.map((r) => eqEl(r))));
      }
      if (!show && k > 0) out.push(shutNote(need, titles));
      panel.replaceChildren(...out);
    }

    box.addEventListener('keydown', (e) => {
      if (ui.view !== 'back' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest && e.target.closest('input,textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); ui.k++; render(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); ui.k = Math.max(0, ui.k - 1); render(); }
    });
    let ro = null;
    let lastW = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = box.clientWidth;
        if (w && Math.abs(w - lastW) > 40) {
          const first = !lastW;
          lastW = w;
          if (!first) render();
        }
      });
      ro.observe(box);
    }
    if (!root.katex && MC.bus) MC.bus.on('mathready', () => render());
    root.requestAnimationFrame && root.requestAnimationFrame(() => { if (box.clientWidth) { lastW = box.clientWidth; render(); } });
    return {
      el,
      update(key) {
        const m = /_(\d+)$/.exec(String(key || ''));
        if (m && +m[1] < U()) ui.t = +m[1];
        render();
      },
      destroy() { if (ro) ro.disconnect(); },
    };
  }

  MC.nnWbw = { ADAPT, STR, model, evaluate, ancestors, dependsOn, paths, countPaths, local, deriv, kind, consumers, zeroWhy, stages, backward, nudge, pairKeys, pairTex, viaTex, barTex, barTexOf, factor, layout, mount };
})(typeof window !== 'undefined' ? window : globalThis);
