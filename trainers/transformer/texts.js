/* =====================================================================================
 * Тренажёр «Трансформер»: тексты плагина MC.nnArch.transformer на трёх языках — названия шагов, вводные, подсказки,
 * узнаваемые ошибки, условие, памятка, итог, проверка задач, схема ответа ИИ. Справка полей — help.js.
 * Числа — только из движка (tf.js). Строки таблиц записаны тройками [ru, en, uz]. TeX — в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const A = MC.nnArch.transformer;
  const R = String.raw;
  const { dims, runOf, readSpec, numErrors, archShort, HN, OUTS, LOSSES, ACTS, READS, NORMS, PLACES, MASKS, FHELP, NUDGE } = A;
  const LG = ['ru', 'en', 'uz'];
  const L3 = (lang) => (lang === 'en' || lang === 'uz' ? lang : 'ru');
  /** Таблица {ключ: [ru, en, uz]} → {ru: {ключ: …}, en: …, uz: …}; вложенные таблицы — так же. */
  const pick3 = (v, k) => (Array.isArray(v) ? v[k] : Object.fromEntries(Object.entries(v).map(([key, q]) => [key, pick3(q, k)])));
  const tr3 = (rows) => Object.fromEntries(LG.map((lg, k) => [lg, pick3(rows, k)]));
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);

  const ACT_NAME = { relu: 'ReLU', gelu: 'GELU', silu: 'SiLU' };
  const OUT_NAME = tr3({ id: ['линейный', 'linear', 'chiziqli'], sig: ['сигмоида', 'sigmoid', 'sigmoida'], softmax: ['softmax', 'softmax', 'softmax'] });
  const LOSS_NAME = tr3({
    mse: [R`квадратичные $\tfrac12\sum_i(\hat y_i - y_i)^2$`, R`squared $\tfrac12\sum_i(\hat y_i - y_i)^2$`, R`kvadratik $\tfrac12\sum_i(\hat y_i - y_i)^2$`],
    bce: [R`бинарная перекрёстная энтропия $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`, R`binary cross-entropy $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`, R`binar kross-entropiya $-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$`],
    ce: [R`перекрёстная энтропия $-\sum_i y_i\ln\hat y_i$`, R`cross-entropy $-\sum_i y_i\ln\hat y_i$`, R`kross-entropiya $-\sum_i y_i\ln\hat y_i$`],
  });

  /* =================================================================================
   * Названия шагов и общие строки
   * ================================================================================= */
  const NB = '\u00a0';
  const itX = { ru: (n) => (n ? ' (шаг' + NB + (n + 1) + ')' : ''), en: (n) => (n ? ' (step' + NB + (n + 1) + ')' : ''), uz: (n) => (n ? ' (' + (n + 1) + '-qadam)' : '') };
  const hdX = { ru: (h) => (h ? 'Голова ' + h + ': ' : ''), en: (h) => (h ? 'Head ' + h + ': ' : ''), uz: (h) => (h ? h + ' bosh: ' : '') };
  const chX = { ru: 'Проверка. ', en: 'Check. ', uz: 'Tekshiruv. ' };
  const upFirst = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  /** Название с приставками: голова (без неё — с большой буквы), у повторного прямого прохода — «Проверка», у обратного — номер шага. */
  const titles = (rows, back) => Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, (lg) => (n, h) => {
    const t = v[LG.indexOf(lg)];
    const body = h ? hdX[lg](h) + t : upFirst(t);
    return back ? body + itX[lg](n) : (n ? chX[lg] : '') + body;
  }]));
  const TITLES = Object.assign(titles({
    px: [R`вход: эмбеддинг плюс позиция, $X = E + P$`, R`input: embedding plus position, $X = E + P$`, R`kirish: embedding plyus pozitsiya, $X = E + P$`],
    nx: [R`нормализация перед вниманием: $\tilde X$`, R`normalization before attention: $\tilde X$`, R`diqqatdan oldingi normallash: $\tilde X$`],
    qkv: [R`запросы $Q$, ключи $K$, значения $V$`, R`queries $Q$, keys $K$, values $V$`, R`so‘rovlar $Q$, kalitlar $K$, qiymatlar $V$`],
    score: [R`оценки сходства $S = \frac{QK^{\mathsf T}}{\sqrt{d_k}}$`, R`similarity scores $S = \frac{QK^{\mathsf T}}{\sqrt{d_k}}$`, R`o‘xshashlik baholari $S = \frac{QK^{\mathsf T}}{\sqrt{d_k}}$`],
    attn: [R`веса внимания $\alpha = \operatorname{softmax}(S)$`, R`attention weights $\alpha = \operatorname{softmax}(S)$`, R`diqqat vaznlari $\alpha = \operatorname{softmax}(S)$`],
    head: [R`выход внимания $H = \alpha V$`, R`attention output $H = \alpha V$`, R`diqqat chiqishi $H = \alpha V$`],
    mix: [R`матрица смешивания: $M = H W^{O}$`, R`the mixing matrix: $M = H W^{O}$`, R`aralashtirish matritsasi: $M = H W^{O}$`],
    resA: ['остаточная связь: вход плюс внимание', 'residual connection: input plus attention', 'qoldiq bog‘lanish: kirish plyus diqqat'],
    normA: ['нормализация строки', 'row normalization', 'satrni normallash'],
    ffn1: ['полносвязный блок (FFN): скрытый слой', 'feed-forward block (FFN): hidden layer', 'to‘liq bog‘langan blok (FFN): yashirin qatlam'],
    ffn2: [R`полносвязный блок (FFN): выход $F = UW^{2} + \mathbf b^{2}$`, R`feed-forward block (FFN): output $F = UW^{2} + \mathbf b^{2}$`, R`to‘liq bog‘langan blok (FFN): chiqish $F = UW^{2} + \mathbf b^{2}$`],
    resB: [R`вторая остаточная связь: плюс FFN, $R'$`, R`second residual connection: plus the FFN, $R'$`, R`ikkinchi qoldiq bog‘lanish: plyus FFN, $R'$`],
    normB: [R`нормализация выхода блока: $\tilde R'$`, R`normalization of the block output: $\tilde R'$`, R`blok chiqishini normallash: $\tilde R'$`],
    out: [R`ответ сети $\hat y$`, R`the network’s answer $\hat y$`, R`tarmoq javobi $\hat y$`],
    loss: ['ошибка и потери', 'error and loss', 'xatolik va yo‘qotish'],
  }), titles({
    dout: [R`обратный проход: ошибка выхода $\delta^{\circ} = \hat y - y$`, R`backward pass: output error $\delta^{\circ} = \hat y - y$`, R`teskari o‘tish: chiqish xatosi $\delta^{\circ} = \hat y - y$`],
    gradU: [R`градиенты выходного слоя: $\frac{\partial L}{\partial W^{U}}$, $\frac{\partial L}{\partial \mathbf b^{U}}$`, R`gradients of the output layer: $\frac{\partial L}{\partial W^{U}}$, $\frac{\partial L}{\partial \mathbf b^{U}}$`, R`chiqish qatlami gradiyentlari: $\frac{\partial L}{\partial W^{U}}$, $\frac{\partial L}{\partial \mathbf b^{U}}$`],
    backMean: ['назад до среднего по позициям', 'back to the mean over positions', 'pozitsiyalar o‘rtachasigacha orqaga'],
    backNormB: ['назад через нормализацию выхода блока', 'back through the normalization of the block output', 'blok chiqishi normallashuvi orqali orqaga'],
    backResB: ['назад к выходу блока', 'back to the block output', 'blok chiqishiga orqaga'],
    backFfn: ['назад через FFN к скрытому слою', 'back through the FFN to the hidden layer', 'FFN orqali yashirin qatlamga orqaga'],
    gradF: ['градиенты весов FFN — сумма по позициям', 'gradients of the FFN weights — a sum over positions', 'FFN vaznlari gradiyentlari — pozitsiyalar bo‘yicha yig‘indi'],
    backNormA: ['назад через нормализацию после внимания', 'back through the normalization after attention', 'diqqatdan keyingi normallash orqali orqaga'],
    backResA: ['назад к выходу внимания', 'back to the attention output', 'diqqat chiqishiga orqaga'],
    gradO: [R`градиент матрицы смешивания $\frac{\partial L}{\partial W^{O}}$`, R`gradient of the mixing matrix $\frac{\partial L}{\partial W^{O}}$`, R`aralashtirish matritsasi gradiyenti $\frac{\partial L}{\partial W^{O}}$`],
    backMix: [R`назад через $W^{O}$: $\frac{\partial L}{\partial H}$`, R`back through $W^{O}$: $\frac{\partial L}{\partial H}$`, R`$W^{O}$ orqali orqaga: $\frac{\partial L}{\partial H}$`],
    backSoft: [R`назад через softmax внимания: $\frac{\partial L}{\partial S}$`, R`back through the softmax of attention: $\frac{\partial L}{\partial S}$`, R`diqqat softmaxi orqali orqaga: $\frac{\partial L}{\partial S}$`],
    backQkv: ['назад к запросам, ключам и значениям', 'back to the queries, keys and values', 'so‘rovlar, kalitlar va qiymatlarga orqaga'],
    gradP: [R`градиенты $W^{Q}$, $W^{K}$, $W^{V}$ — сумма по позициям`, R`gradients of $W^{Q}$, $W^{K}$, $W^{V}$ — a sum over positions`, R`$W^{Q}$, $W^{K}$, $W^{V}$ gradiyentlari — pozitsiyalar bo‘yicha yig‘indi`],
    updU: ['обновление выходного слоя', 'update of the output layer', 'chiqish qatlamini yangilash'],
    updF: ['обновление FFN', 'update of the FFN', 'FFN ni yangilash'],
    updO: [R`обновление $W^{O}$`, R`update of $W^{O}$`, R`$W^{O}$ ni yangilash`],
    updP: [R`обновление $W^{Q}$, $W^{K}$, $W^{V}$`, R`update of $W^{Q}$, $W^{K}$, $W^{V}$`, R`$W^{Q}$, $W^{K}$, $W^{V}$ ni yangilash`],
  }, true));
  const tfOf = (lg) => Object.fromEntries(Object.keys(TITLES).map((k) => [k, TITLES[k](lg)]));

  const T = {
    ru: {
      title: 'Трансформер', kind: 'Трансформер (Transformer)',
      summary: 'Тренажёр: трансформер по косточкам — позиции, запросы, ключи и значения, веса внимания, маска, головы, остаточные связи, нормализация, FFN, ответ и потери, обратный проход через softmax и шаг обучения; каждое число расшифровано.',
      kindDesc: R`Внимание $H = \operatorname{softmax}\!\Bigl(\frac{QK^{\mathsf T}}{\sqrt{d_k}}\Bigr)V$, где $Q = XW^{Q}$, $K = XW^{K}$, $V = XW^{V}$; затем остаточная связь, нормализация и FFN. Обратный проход идёт через softmax: $\frac{\partial L}{\partial s_{ij}} = \alpha_{ij}\bigl(\frac{\partial L}{\partial \alpha_{ij}} - \sum_k\alpha_{ik}\frac{\partial L}{\partial \alpha_{ik}}\bigr)$.`,
      levels: [
        { name: 'Простой', desc: 'Одно внимание с одной головой, 2–3 токена, ответ с последней позиции: запросы, ключи, значения, веса внимания и первый обратный проход через softmax.' },
        { name: 'Средний', desc: 'Две головы и матрица W^O, причинная маска с ответом на каждой позиции, позиционное кодирование, остаточная связь, перекрёстное внимание.' },
        { name: 'Сложный', desc: 'Целый блок: остаточные связи, LayerNorm или RMSNorm, FFN с ReLU, GELU или SiLU, softmax по словарю, два шага обучения.' },
      ],
      modesHint: { guided: R`каждое промежуточное число: $\mu$ и $\sigma$ нормализации, суммы FFN, $\frac{\partial L}{\partial\alpha}$ и среднее $\overline g$, разность $\hat y - y$`, free: R`главные числа: $Q$, $K$, $V$, оценки, веса внимания, выходы слоёв, ответ, потери, градиенты и новые параметры` },
      task: (n) => (n === 0 ? 'Сделайте прямой проход, посчитайте потери и обратным проходом найдите градиенты всех параметров.' : 'Сделайте ' + (n === 1 ? 'один шаг обучения' : n + ' шага обучения') + ': прямой проход, потери, обратный проход через внимание, обновление всех параметров и проверка с новыми весами.'),
      arch: 'Устройство', lossL: 'Потери', data: 'Данные', start: 'Начальные параметры', step: 'шаг',
      tokens: (n) => n + ' токена', dim: 'размерность', heads: (n) => (n === 1 ? 'одна голова' : 'две головы'),
      self: 'самовнимание', cross: (S) => 'перекрёстное внимание: ключи и значения — из памяти кодировщика (строк: ' + S + ')', causal: 'причинная маска (позиция видит себя и прошлое)', full: 'без маски (видны все позиции)',
      res: 'остаточные связи', noRes: 'без остаточных связей', ln: 'LayerNorm', rms: 'RMSNorm', post: 'после суммы (post-norm)', pre: 'перед подслоем (pre-norm)', normNote: R`Нормализация — без обучаемых $\gamma$, $\beta$ и без $\varepsilon$.`, noO: R`Выход внимания идёт дальше без матрицы $W^{O}$.`,
      geluNote: R`GELU считается по приближению $\varphi(z) = z\,\sigma(c\,z)$, $c = 1{,}702$.`, siluNote: R`SiLU: $\varphi(z) = z\,\sigma(z)$.`, ffn: 'FFN, ширина скрытого слоя', out: 'выход',
      last: 'ответ — с последней позиции, поэтому нужен только её запрос', each: 'ответ на каждой позиции, потери складываются', mean: 'ответ — со среднего по позициям',
      target: 'правильный ответ', targets: 'правильные ответы', embFix: R`Входы $X$ заданы и не обучаются.`, posL: 'позиции', emb: 'эмбеддинги', mem: 'память',
      moreNote: (n) => (n === 0 ? 'По условию — один прямой и обратный проход. Хотите обучать дальше — создайте следующий шаг: ' : 'По условию — ' + (n === 1 ? '1 шаг обучения' : n + ' шага обучения') + '. Хотите ещё — создайте следующий шаг: ') + R`обновление всех параметров $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$ и новый прямой проход.`,
    },
    en: {
      title: 'Transformer', kind: 'Transformer',
      summary: 'Practice: a transformer bone by bone — positions, queries, keys and values, attention weights, the mask, heads, residual connections, normalization, the FFN, the answer and the loss, the backward pass through softmax and a training step; every number decoded.',
      kindDesc: R`Attention $H = \operatorname{softmax}\!\Bigl(\frac{QK^{\mathsf T}}{\sqrt{d_k}}\Bigr)V$ with $Q = XW^{Q}$, $K = XW^{K}$, $V = XW^{V}$; then a residual connection, normalization and the FFN. The backward pass goes through softmax: $\frac{\partial L}{\partial s_{ij}} = \alpha_{ij}\bigl(\frac{\partial L}{\partial \alpha_{ij}} - \sum_k\alpha_{ik}\frac{\partial L}{\partial \alpha_{ik}}\bigr)$.`,
      levels: [
        { name: 'Easy', desc: 'One attention layer with one head, 2–3 tokens, the answer from the last position: queries, keys, values, attention weights and the first backward pass through softmax.' },
        { name: 'Medium', desc: 'Two heads and the matrix W^O, a causal mask with an answer at every position, positional encoding, a residual connection, cross-attention.' },
        { name: 'Hard', desc: 'A whole block: residual connections, LayerNorm or RMSNorm, an FFN with ReLU, GELU or SiLU, softmax over a vocabulary, two training steps.' },
      ],
      modesHint: { guided: R`every intermediate number: $\mu$ and $\sigma$ of the normalization, the FFN sums, $\frac{\partial L}{\partial\alpha}$ and the mean $\overline g$, the difference $\hat y - y$`, free: R`the main numbers: $Q$, $K$, $V$, the scores, the attention weights, the layer outputs, the answer, the loss, gradients and new parameters` },
      task: (n) => (n === 0 ? 'Do the forward pass, compute the loss and find the gradients of all parameters by the backward pass.' : 'Make ' + (n === 1 ? 'one training step' : n + ' training steps') + ': the forward pass, the loss, the backward pass through attention, the update of all parameters and a check with the new weights.'),
      arch: 'Structure', lossL: 'Loss', data: 'Data', start: 'Initial parameters', step: 'step',
      tokens: (n) => n + ' tokens', dim: 'dimension', heads: (n) => (n === 1 ? 'one head' : 'two heads'),
      self: 'self-attention', cross: (S) => 'cross-attention: keys and values come from the encoder memory (rows: ' + S + ')', causal: 'causal mask (a position sees itself and the past)', full: 'no mask (all positions are visible)',
      res: 'residual connections', noRes: 'no residual connections', ln: 'LayerNorm', rms: 'RMSNorm', post: 'after the sum (post-norm)', pre: 'before the sublayer (pre-norm)', normNote: R`The normalization has no trainable $\gamma$, $\beta$ and no $\varepsilon$.`, noO: R`The attention output goes on without a matrix $W^{O}$.`,
      geluNote: R`GELU is computed by the approximation $\varphi(z) = z\,\sigma(c\,z)$, $c = 1.702$.`, siluNote: R`SiLU: $\varphi(z) = z\,\sigma(z)$.`, ffn: 'an FFN, hidden layer width', out: 'output',
      last: 'the answer is read from the last position, so only its query is needed', each: 'an answer at every position, the losses add up', mean: 'the answer is read from the mean over positions',
      target: 'correct answer', targets: 'correct answers', embFix: R`The inputs $X$ are given and are not trained.`, posL: 'positions', emb: 'embeddings', mem: 'memory',
      moreNote: (n) => (n === 0 ? 'The problem asks for one forward and backward pass. Want to train further — create the next step: ' : 'The problem asks for ' + (n === 1 ? '1 training step' : n + ' training steps') + '. Want more — create the next step: ') + R`the update of all parameters $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$ and a new forward pass.`,
    },
    uz: {
      title: 'Transformer', kind: 'Transformer',
      summary: 'Mashq: transformer mayda detallarigacha — pozitsiyalar, so‘rovlar, kalitlar va qiymatlar, diqqat vaznlari, niqob, boshlar, qoldiq bog‘lanishlar, normallash, FFN, javob va yo‘qotish, softmax orqali teskari o‘tish va o‘qitish qadami; har bir son ochib beriladi.',
      kindDesc: R`Diqqat $H = \operatorname{softmax}\!\Bigl(\frac{QK^{\mathsf T}}{\sqrt{d_k}}\Bigr)V$, bunda $Q = XW^{Q}$, $K = XW^{K}$, $V = XW^{V}$; keyin qoldiq bog‘lanish, normallash va FFN. Teskari o‘tish softmax orqali ketadi: $\frac{\partial L}{\partial s_{ij}} = \alpha_{ij}\bigl(\frac{\partial L}{\partial \alpha_{ij}} - \sum_k\alpha_{ik}\frac{\partial L}{\partial \alpha_{ik}}\bigr)$.`,
      levels: [
        { name: 'Oson', desc: 'Bitta boshli bitta diqqat, 2–3 token, javob oxirgi pozitsiyadan: so‘rovlar, kalitlar, qiymatlar, diqqat vaznlari va softmax orqali birinchi teskari o‘tish.' },
        { name: 'O‘rta', desc: 'Ikki bosh va W^O matritsa, har pozitsiyada javobli sababiy niqob, pozitsion kodlash, qoldiq bog‘lanish, kesishgan diqqat.' },
        { name: 'Qiyin', desc: 'Butun blok: qoldiq bog‘lanishlar, LayerNorm yoki RMSNorm, ReLU, GELU yoki SiLU li FFN, lug‘at bo‘yicha softmax, ikki o‘qitish qadami.' },
      ],
      modesHint: { guided: R`har bir oraliq son: normallashning $\mu$ va $\sigma$ si, FFN yig‘indilari, $\frac{\partial L}{\partial\alpha}$ va $\overline g$ o‘rtacha, $\hat y - y$ ayirma`, free: R`asosiy sonlar: $Q$, $K$, $V$, baholar, diqqat vaznlari, qatlam chiqishlari, javob, yo‘qotish, gradiyentlar va yangi parametrlar` },
      task: (n) => (n === 0 ? 'To‘g‘ri o‘tishni bajaring, yo‘qotishni hisoblang va teskari o‘tish bilan barcha parametrlar gradiyentlarini toping.' : n + ' ta o‘qitish qadamini bajaring: to‘g‘ri o‘tish, yo‘qotish, diqqat orqali teskari o‘tish, barcha parametrlarni yangilash va yangi vaznlar bilan tekshiruv.'),
      arch: 'Tuzilishi', lossL: 'Yo‘qotish', data: 'Ma’lumotlar', start: 'Boshlang‘ich parametrlar', step: 'qadam',
      tokens: (n) => n + ' ta token', dim: 'o‘lcham', heads: (n) => (n === 1 ? 'bitta bosh' : 'ikkita bosh'),
      self: 'o‘ziga diqqat', cross: (S) => 'kesishgan diqqat: kalitlar va qiymatlar — kodlovchi xotirasidan (satrlar: ' + S + ')', causal: 'sababiy niqob (pozitsiya o‘zini va o‘tmishni ko‘radi)', full: 'niqobsiz (barcha pozitsiyalar ko‘rinadi)',
      res: 'qoldiq bog‘lanishlar', noRes: 'qoldiq bog‘lanishlarsiz', ln: 'LayerNorm', rms: 'RMSNorm', post: 'yig‘indidan keyin (post-norm)', pre: 'qatlamcha oldidan (pre-norm)', normNote: R`Normallashda o‘qitiladigan $\gamma$, $\beta$ va $\varepsilon$ yo‘q.`, noO: R`Diqqat chiqishi $W^{O}$ matritsasiz keyinga ketadi.`,
      geluNote: R`GELU $\varphi(z) = z\,\sigma(c\,z)$, $c = 1{,}702$ yaqinlashuv bo‘yicha hisoblanadi.`, siluNote: R`SiLU: $\varphi(z) = z\,\sigma(z)$.`, ffn: 'FFN, yashirin qatlam kengligi', out: 'chiqish',
      last: 'javob oxirgi pozitsiyadan o‘qiladi, shuning uchun faqat uning so‘rovi kerak', each: 'har pozitsiyada javob, yo‘qotishlar qo‘shiladi', mean: 'javob pozitsiyalar o‘rtachasidan o‘qiladi',
      target: 'to‘g‘ri javob', targets: 'to‘g‘ri javoblar', embFix: R`$X$ kirishlar berilgan va o‘qitilmaydi.`, posL: 'pozitsiyalar', emb: 'embeddinglar', mem: 'xotira',
      moreNote: (n) => (n === 0 ? 'Shart bo‘yicha — bitta to‘g‘ri va teskari o‘tish. Davom ettirmoqchi bo‘lsangiz, keyingi qadamni yarating: ' : 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami. Davom ettirish uchun keyingi qadamni yarating: ') + R`barcha parametrlarni yangilash $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial \theta})$ va yangi to‘g‘ri o‘tish.`,
    },
  };
  const TL = (lang) => T[L3(lang)];

  /* =================================================================================
   * Вводные шага и подсказки
   * ================================================================================= */
  const by = (rows) => tr3(Object.fromEntries(Object.entries(rows).map(([k, v]) => ['tf.' + k, v])));
  /** Тройка из функции условия: для вводной (узел, кто использует, p) и для подсказки (p). */
  const pick = (f) => LG.map((_, k) => (a, b, p) => f(p.transformer, dims(p.transformer))[k]);
  const hpick = (f) => LG.map((_, k) => (p) => f(p.transformer, dims(p.transformer))[k]);
  const add = (base, on, tail) => (on ? base.map((t, k) => t + tail[k]) : base);

  const normIntro = (s) => (s.norm === 'ln'
    ? [R`LayerNorm приводит числа одной строки к среднему 0 и разбросу 1: вычесть $\mu$, разделить на $\sigma$. Каждая позиция — сама по себе.`, R`LayerNorm brings the numbers of one row to mean 0 and spread 1: subtract $\mu$, divide by $\sigma$. Every position is on its own.`, R`LayerNorm bitta satr sonlarini o‘rtachasi 0, tarqoqligi 1 holatga keltiradi: $\mu$ ni ayirish, $\sigma$ ga bo‘lish. Har pozitsiya alohida.`]
    : [R`RMSNorm только делит строку на её среднее квадратичное $\sigma$, среднее не вычитает — так устроены LLaMA и многие новые модели.`, R`RMSNorm only divides the row by its root mean square $\sigma$ and does not subtract the mean — this is how LLaMA and many recent models work.`, R`RMSNorm satrni faqat o‘rtacha kvadratik qiymati $\sigma$ ga bo‘ladi, o‘rtachani ayirmaydi — LLaMA va ko‘p yangi modellar shunday.`]);
  const normBack = pick((s) => (s.norm === 'ln'
    ? [R`Каждое число строки меняет и себя, и $\mu$, и $\sigma$ — пути три, вклады складываются: сначала $\frac{\partial L}{\partial\sigma}$, затем $\frac{\partial L}{\partial\mu}$, затем числа строки.`, R`Every number of the row changes itself, $\mu$ and $\sigma$ — three paths, the contributions add up: first $\frac{\partial L}{\partial\sigma}$, then $\frac{\partial L}{\partial\mu}$, then the numbers of the row.`, R`Satrning har bir soni o‘zini ham, $\mu$ ni ham, $\sigma$ ni ham o‘zgartiradi — yo‘l uchta, hissalar qo‘shiladi: avval $\frac{\partial L}{\partial\sigma}$, keyin $\frac{\partial L}{\partial\mu}$, keyin satr sonlari.`]
    : [R`Каждое число строки меняет и себя, и общий делитель $\sigma$ — два пути, вклады складываются.`, R`Every number of the row changes itself and the common divisor $\sigma$ — two paths, the contributions add up.`, R`Satrning har bir soni o‘zini ham, umumiy bo‘luvchi $\sigma$ ni ham o‘zgartiradi — ikki yo‘l, hissalar qo‘shiladi.`]));
  const upd = [R`Каждый параметр сдвигается против своего градиента: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$. Все градиенты найдены при старых весах.`, R`Every parameter moves against its gradient: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$. All gradients were found with the old weights.`, R`Har bir parametr o‘z gradiyentiga qarshi siljiydi: $\theta \leftarrow \theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$. Barcha gradiyentlar eski vaznlarda topilgan.`];

  const INTRO = by({
    px: [R`Внимание не знает порядка слов: если переставить входы, веса просто переставятся вместе с ними. Поэтому к эмбеддингу токена прибавляют вектор его места.`, R`Attention does not know the order of words: permute the inputs and the weights are simply permuted with them. That is why the vector of the place is added to the token embedding.`, R`Diqqat so‘zlar tartibini bilmaydi: kirishlar o‘rni almashsa, vaznlar ham shular bilan almashadi. Shuning uchun token embeddingiga o‘rin vektori qo‘shiladi.`],
    nx: pick((s) => add([R`Pre-norm: в подслой идёт нормированная строка, а остаточная связь проносит вход без изменений. `, R`Pre-norm: a normalized row goes into the sublayer, while the residual connection carries the input unchanged. `, R`Pre-norm: qatlamchaga normallangan satr kiradi, qoldiq bog‘lanish esa kirishni o‘zgarishsiz olib o‘tadi. `], true, normIntro(s))),
    qkv: pick((s, d) => add(d.cross
      ? [R`Запрос — «что ищет позиция», он из входа: $Q = XW^{Q}$. Ключи и значения — из памяти кодировщика $C$: $K = CW^{K}$, $V = CW^{V}$.`, R`A query is “what the position is looking for”; it comes from the input: $Q = XW^{Q}$. Keys and values come from the encoder memory $C$: $K = CW^{K}$, $V = CW^{V}$.`, R`So‘rov — «pozitsiya nimani qidiryapti», u kirishdan: $Q = XW^{Q}$. Kalitlar va qiymatlar — kodlovchi xotirasi $C$ dan: $K = CW^{K}$, $V = CW^{V}$.`]
      : ['Каждая строка входа превращается в три: запрос («что я ищу»), ключ («по чему меня найти») и значение («что я отдам»). Матрицы одни и те же для всех позиций.', 'Every input row turns into three: a query (“what I am looking for”), a key (“how to find me”) and a value (“what I give”). The matrices are the same for all positions.', 'Har bir kirish satri uchtaga aylanadi: so‘rov («nimani qidiryapman»), kalit («meni nima bo‘yicha topish mumkin») va qiymat («nima beraman»). Matritsalar barcha pozitsiyalar uchun bir xil.'],
    s.read === 'last', [' Ответ читают с последней позиции, поэтому запрос нужен только ей.', ' The answer is read from the last position, so only it needs a query.', ' Javob oxirgi pozitsiyadan o‘qiladi, shuning uchun so‘rov faqat unga kerak.'])),
    score: pick((s, d) => add(add([R`Оценка $s_{ij}$ — насколько запрос позиции $i$ похож на ключ позиции $j$: скалярное произведение`, R`The score $s_{ij}$ tells how similar the query of position $i$ is to the key of position $j$: a dot product`, R`$s_{ij}$ baho — $i$-pozitsiya so‘rovi $j$-pozitsiya kalitiga qanchalik o‘xshashligi: skalyar ko‘paytma`], true, d.dk > 1
      ? [R`, делённое на $\sqrt{d_k}$, чтобы разброс оценок не рос с размерностью.`, R` divided by $\sqrt{d_k}$, so that the spread of the scores does not grow with the dimension.`, R`, baholar tarqoqligi o‘lcham bilan o‘smasligi uchun $\sqrt{d_k}$ ga bo‘linadi.`]
      : [R`. Здесь $d_k = 1$, поэтому делитель $\sqrt{d_k}$ равен 1.`, R`. Here $d_k = 1$, so the divisor $\sqrt{d_k}$ is 1.`, R`. Bu yerda $d_k = 1$, shuning uchun $\sqrt{d_k}$ bo‘luvchi 1 ga teng.`]),
    s.mask === 'causal', [R` Оценок «в будущее» нет: маска ставит туда $-\infty$.`, R` There are no scores “into the future”: the mask puts $-\infty$ there.`, R` «Kelajakka» baholar yo‘q: niqob u yerga $-\infty$ qo‘yadi.`])),
    attn: pick((s) => add(['Softmax по строке превращает оценки одного запроса в доли: они положительны и в сумме дают 1.', 'Softmax over a row turns the scores of one query into shares: they are positive and add up to 1.', 'Satr bo‘yicha softmax bitta so‘rov baholarini ulushlarga aylantiradi: ular musbat va yig‘indisi 1.'],
      s.mask === 'causal', [' Замаскированные позиции получают ровно 0 — в знаменателе их нет.', ' Masked positions get exactly 0 — they are not in the denominator.', ' Niqoblangan pozitsiyalar aynan 0 oladi — maxrajda ular yo‘q.'])),
    head: [R`Позиция собирает значения всех, кого видит, с весами внимания — это взвешенное среднее строк $V$.`, R`A position gathers the values of everyone it sees, with the attention weights — a weighted mean of the rows of $V$.`, R`Pozitsiya ko‘rayotganlarining qiymatlarini diqqat vaznlari bilan yig‘adi — bu $V$ satrlarining vaznli o‘rtachasi.`],
    mix: pick((s, d) => (d.nH > 1
      ? [R`Выходы голов ставят рядом в одну строку, а матрица $W^{O}$ смешивает то, что они нашли.`, R`The outputs of the heads are placed side by side in one row, and the matrix $W^{O}$ mixes what they found.`, R`Boshlar chiqishlari bitta satrga yonma-yon qo‘yiladi, $W^{O}$ matritsa esa ular topganini aralashtiradi.`]
      : [R`Матрица $W^{O}$ переводит выход внимания в размерность входа.`, R`The matrix $W^{O}$ brings the attention output to the input dimension.`, R`$W^{O}$ matritsa diqqat chiqishini kirish o‘lchamiga o‘tkazadi.`])),
    resA: ['Внимание не заменяет вход, а добавляет к нему поправку. По этой же дорожке градиент пройдёт назад без множителей.', 'Attention does not replace the input, it adds a correction to it. The gradient will come back along the same path without any factors.', 'Diqqat kirishni almashtirmaydi, unga tuzatma qo‘shadi. Gradiyent ham shu yo‘ldan ko‘paytuvchilarsiz qaytadi.'],
    normA: pick(normIntro),
    ffn1: [R`FFN работает с каждой позицией отдельно: строка на матрицу $W^{1}$ плюс сдвиг, затем активация. Обмен между позициями был только во внимании.`, R`The FFN works with every position separately: the row times the matrix $W^{1}$ plus a bias, then the activation. Positions exchanged information only in attention.`, R`FFN har pozitsiya bilan alohida ishlaydi: satr $W^{1}$ matritsaga plyus siljish, keyin aktivatsiya. Pozitsiyalar faqat diqqatda ma’lumot almashgan edi.`],
    ffn2: ['Второй слой FFN возвращает размерность строки. Активации после него нет.', 'The second FFN layer restores the dimension of the row. There is no activation after it.', 'FFN ning ikkinchi qatlami satr o‘lchamini tiklaydi. Undan keyin aktivatsiya yo‘q.'],
    resB: ['Снова остаточная связь: FFN тоже добавляет поправку к тому, что уже есть.', 'A residual connection again: the FFN also adds a correction to what is already there.', 'Yana qoldiq bog‘lanish: FFN ham bor narsaga tuzatma qo‘shadi.'],
    normB: pick(normIntro),
    out: pick((s, d) => add(d.mean
      ? [R`Сначала среднее строк по позициям, затем линейный слой $W^{U}$, $\mathbf b^{U}$`, R`First the mean of the rows over positions, then the linear layer $W^{U}$, $\mathbf b^{U}$`, R`Avval satrlarning pozitsiyalar bo‘yicha o‘rtachasi, keyin $W^{U}$, $\mathbf b^{U}$ chiziqli qatlam`]
      : [R`Строку позиции читает линейный слой $W^{U}$, $\mathbf b^{U}$`, R`The row of the position is read by the linear layer $W^{U}$, $\mathbf b^{U}$`, R`Pozitsiya satrini $W^{U}$, $\mathbf b^{U}$ chiziqli qatlam o‘qiydi`],
    true, s.out === 'id' ? ['.', '.', '.'] : [', затем активация выхода.', ', then the output activation.', ', keyin chiqish aktivatsiyasi.'])),
    loss: pick((s, d) => (d.all
      ? [R`Сравните ответы с правильными $y$; потери позиций складываются: $L = \sum_t L_t$.`, R`Compare the answers with the correct $y$; the losses of the positions add up: $L = \sum_t L_t$.`, R`Javoblarni to‘g‘ri $y$ bilan solishtiring; pozitsiyalar yo‘qotishlari qo‘shiladi: $L = \sum_t L_t$.`]
      : [R`Сравните ответ с правильным $y$ и подставьте в формулу потерь.`, R`Compare the answer with the correct $y$ and put it into the loss formula.`, R`Javobni to‘g‘ri $y$ bilan solishtiring va yo‘qotish formulasiga qo‘ying.`])),
    dout: ['Обратный проход начинается с выхода. Для этой пары «выход и потери» производные сокращаются до простой разности.', 'The backward pass starts at the output. For this pair of output and loss the derivatives cancel down to a simple difference.', 'Teskari o‘tish chiqishdan boshlanadi. Bu «chiqish va yo‘qotish» juftida hosilalar oddiy ayirmagacha qisqaradi.'],
    gradU: [R`Вес $W^{U}$ умножал число строки — на него и умножается $\delta^{\circ}$. Если ответов несколько, вклады позиций складываются.`, R`The weight $W^{U}$ multiplied a number of the row — so $\delta^{\circ}$ is multiplied by it. With several answers the contributions of the positions add up.`, R`$W^{U}$ vazn satr sonini ko‘paytirgan — $\delta^{\circ}$ ham shunga ko‘paytiriladi. Javob bir nechta bo‘lsa, pozitsiyalar hissalari qo‘shiladi.`],
    backMean: [R`Выходной слой читал среднее: ошибка возвращается к нему через $W^{U}$.`, R`The output layer read the mean: the error returns to it through $W^{U}$.`, R`Chiqish qatlami o‘rtachani o‘qigan: xato unga $W^{U}$ orqali qaytadi.`],
    backNormB: normBack,
    backResB: ['Градиент по выходу блока. Дальше он без изменений идёт и в FFN, и по остаточной связи: у суммы обе производные равны 1.', 'The gradient of the block output. From here it goes unchanged both into the FFN and along the residual connection: both derivatives of a sum are 1.', 'Blok chiqishi bo‘yicha gradiyent. Bu yerdan u FFN ga ham, qoldiq bog‘lanish bo‘ylab ham o‘zgarishsiz ketadi: yig‘indining ikkala hosilasi 1.'],
    backFfn: [R`Через $W^{2}$ назад к скрытому слою, затем множитель $\varphi'(z)$.`, R`Back through $W^{2}$ to the hidden layer, then the factor $\varphi'(z)$.`, R`$W^{2}$ orqali yashirin qatlamga orqaga, keyin $\varphi'(z)$ ko‘paytuvchi.`],
    gradF: ['Одни и те же веса FFN работали на всех позициях, поэтому их градиент — сумма по позициям.', 'The same FFN weights worked at all positions, so their gradient is a sum over positions.', 'FFN ning bir xil vaznlari barcha pozitsiyalarda ishlagan, shuning uchun gradiyenti — pozitsiyalar bo‘yicha yig‘indi.'],
    backNormA: normBack,
    backResA: ['Строка влияет на потери всеми путями, которые из неё выходят, — их вклады складываются. Если есть остаточная связь, один из путей идёт мимо подслоя с множителем 1.', 'The row affects the loss along every path that leaves it — their contributions add up. If there is a residual connection, one of the paths goes past the sublayer with factor 1.', 'Satr yo‘qotishga undan chiqadigan barcha yo‘llar bo‘ylab ta’sir qiladi — hissalari qo‘shiladi. Qoldiq bog‘lanish bo‘lsa, yo‘llardan biri 1 ko‘paytuvchi bilan qatlamcha yonidan o‘tadi.'],
    gradO: [R`Элемент $w^{O}_{ij}$ умножал $i$-е число строки голов и попадал в $j$-е число выхода.`, R`The element $w^{O}_{ij}$ multiplied the $i$-th number of the row of heads and went into the $j$-th number of the output.`, R`$w^{O}_{ij}$ element boshlar satrining $i$-sonini ko‘paytirib, chiqishning $j$-soniga tushgan.`],
    backMix: pick((s, d) => (d.nH > 1
      ? [R`Каждая голова получает свою часть ошибки: градиент проходит через $(W^{O})^{\mathsf T}$ и делится между головами.`, R`Every head gets its share of the error: the gradient passes through $(W^{O})^{\mathsf T}$ and is split between the heads.`, R`Har bir bosh xatoning o‘z qismini oladi: gradiyent $(W^{O})^{\mathsf T}$ orqali o‘tib, boshlar orasida bo‘linadi.`]
      : [R`Градиент возвращается к выходу внимания через $(W^{O})^{\mathsf T}$.`, R`The gradient returns to the attention output through $(W^{O})^{\mathsf T}$.`, R`Gradiyent diqqat chiqishiga $(W^{O})^{\mathsf T}$ orqali qaytadi.`])),
    backSoft: [R`Веса одной строки связаны: увеличить один можно только за счёт других. Поэтому назад через softmax идёт отличие от среднего: $\alpha_{ij}\bigl(g_{ij} - \overline g_i\bigr)$, где $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$, $\overline g_i = \sum_k\alpha_{ik}g_{ik}$.`, R`The weights of one row are tied together: one can grow only at the expense of the others. So what goes back through softmax is the difference from the mean: $\alpha_{ij}\bigl(g_{ij} - \overline g_i\bigr)$ with $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$, $\overline g_i = \sum_k\alpha_{ik}g_{ik}$.`, R`Bitta satr vaznlari o‘zaro bog‘langan: bittasi faqat boshqalari hisobiga o‘sadi. Shuning uchun softmax orqali orqaga o‘rtachadan farq ketadi: $\alpha_{ij}\bigl(g_{ij} - \overline g_i\bigr)$, bunda $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$, $\overline g_i = \sum_k\alpha_{ik}g_{ik}$.`],
    backQkv: ['Запрос получает вклады от всех ключей своей строки, ключ — от всех запросов, которые на него смотрели, значение — от всех, кто его взял.', 'A query gets contributions from all keys of its row, a key — from all queries that looked at it, a value — from everyone who took it.', 'So‘rov o‘z satridagi barcha kalitlardan, kalit — unga qaragan barcha so‘rovlardan, qiymat — uni olgan barchadan hissa oladi.'],
    gradP: ['Одна матрица обслуживала все позиции — её градиент складывается из вкладов позиций: вход позиции на ошибку её запроса, ключа или значения.', 'One matrix served all positions — its gradient is the sum of the contributions of the positions: the input of a position times the error of its query, key or value.', 'Bitta matritsa barcha pozitsiyalarga xizmat qilgan — gradiyenti pozitsiyalar hissalaridan yig‘iladi: pozitsiya kirishi uning so‘rovi, kaliti yoki qiymati xatosiga.'],
    updU: upd, updF: upd, updO: upd, updP: upd,
  });

  const normHint = hpick((s) => (s.norm === 'ln'
    ? [R`Среднее строки $\mu$; затем $\sigma$ — корень из среднего квадрата отклонений (делите на количество чисел $d$, не на $d - 1$); затем вычесть $\mu$ и разделить на $\sigma$.`, R`The mean of the row $\mu$; then $\sigma$ — the root of the mean squared deviation (divide by the count $d$, not by $d - 1$); then subtract $\mu$ and divide by $\sigma$.`, R`Satr o‘rtachasi $\mu$; keyin $\sigma$ — chetlanishlar kvadratlari o‘rtachasining ildizi ($d - 1$ ga emas, sonlar soni $d$ ga bo‘ling); keyin $\mu$ ni ayirib, $\sigma$ ga bo‘ling.`]
    : [R`$\sigma$ — корень из среднего квадрата чисел строки; затем каждое число делится на $\sigma$. Среднее не вычитается.`, R`$\sigma$ is the root of the mean square of the numbers of the row; then every number is divided by $\sigma$. The mean is not subtracted.`, R`$\sigma$ — satr sonlari kvadratlari o‘rtachasining ildizi; keyin har bir son $\sigma$ ga bo‘linadi. O‘rtacha ayirilmaydi.`]));
  const normBackHint = hpick((s) => (s.norm === 'ln'
    ? [R`Нормированное число $y_i = (x_i - \mu)/\sigma$. Поэтому $\frac{\partial L}{\partial\sigma} = -\frac1\sigma\sum_i g_i y_i$, $\frac{\partial L}{\partial\mu} = -\frac1\sigma\sum_i g_i$, где $g_i$ — градиент по $y_i$.`, R`The normalized number is $y_i = (x_i - \mu)/\sigma$. So $\frac{\partial L}{\partial\sigma} = -\frac1\sigma\sum_i g_i y_i$, $\frac{\partial L}{\partial\mu} = -\frac1\sigma\sum_i g_i$, where $g_i$ is the gradient of $y_i$.`, R`Normallangan son $y_i = (x_i - \mu)/\sigma$. Shuning uchun $\frac{\partial L}{\partial\sigma} = -\frac1\sigma\sum_i g_i y_i$, $\frac{\partial L}{\partial\mu} = -\frac1\sigma\sum_i g_i$, bunda $g_i$ — $y_i$ bo‘yicha gradiyent.`]
    : [R`Нормированное число $y_i = x_i/\sigma$, поэтому $\frac{\partial L}{\partial\sigma} = -\frac1\sigma\sum_i g_i y_i$, где $g_i$ — градиент по $y_i$.`, R`The normalized number is $y_i = x_i/\sigma$, so $\frac{\partial L}{\partial\sigma} = -\frac1\sigma\sum_i g_i y_i$, where $g_i$ is the gradient of $y_i$.`, R`Normallangan son $y_i = x_i/\sigma$, shuning uchun $\frac{\partial L}{\partial\sigma} = -\frac1\sigma\sum_i g_i y_i$, bunda $g_i$ — $y_i$ bo‘yicha gradiyent.`]));
  const updHint = [R`Старое значение плюс сдвиг $-\eta\,\frac{\partial L}{\partial\theta}$. Градиент положителен — параметр уменьшается.`, R`The old value plus the shift $-\eta\,\frac{\partial L}{\partial\theta}$. A positive gradient makes the parameter smaller.`, R`Eski qiymat plyus $-\eta\,\frac{\partial L}{\partial\theta}$ siljish. Gradiyent musbat bo‘lsa, parametr kamayadi.`];
  const PHI = { relu: [R`$\varphi(z) = \max(0, z)$`, R`$\varphi(z) = \max(0, z)$`, R`$\varphi(z) = \max(0, z)$`], gelu: [R`$\varphi(z) = z\,\sigma(1{,}702\,z)$`, R`$\varphi(z) = z\,\sigma(1.702\,z)$`, R`$\varphi(z) = z\,\sigma(1{,}702\,z)$`], silu: [R`$\varphi(z) = z\,\sigma(z)$`, R`$\varphi(z) = z\,\sigma(z)$`, R`$\varphi(z) = z\,\sigma(z)$`] };

  const HINT = by({
    px: ['Сложите числа, стоящие на одном месте: эмбеддинг и позиция.', 'Add the numbers standing at the same place: the embedding and the position.', 'Bir xil o‘rindagi sonlarni qo‘shing: embedding va pozitsiya.'],
    nx: normHint, normA: normHint, normB: normHint,
    qkv: hpick((s, d) => (d.cross
      ? [R`Строка на столбец матрицы. Запрос считается от строки входа $X$, ключи и значения — от строк памяти $C$.`, R`A row times a column of the matrix. The query is computed from the input row $X$, keys and values — from the rows of the memory $C$.`, R`Satr matritsa ustuniga. So‘rov $X$ kirish satridan, kalitlar va qiymatlar — $C$ xotira satrlaridan hisoblanadi.`]
      : [R`Строка позиции на столбец матрицы. У запроса, ключа и значения матрицы разные — $W^{Q}$, $W^{K}$, $W^{V}$, а строка входа та же.`, R`The row of the position times a column of the matrix. The query, the key and the value have different matrices — $W^{Q}$, $W^{K}$, $W^{V}$ — but the same input row.`, R`Pozitsiya satri matritsa ustuniga. So‘rov, kalit va qiymatning matritsalari har xil — $W^{Q}$, $W^{K}$, $W^{V}$, kirish satri esa bir xil.`])),
    score: hpick((s, d) => add(['Первый индекс — чей запрос, второй — чей ключ. Перемножьте числа запроса и ключа попарно и сложите', 'The first index is whose query, the second — whose key. Multiply the numbers of the query and the key pairwise and add', 'Birinchi indeks — kimning so‘rovi, ikkinchisi — kimning kaliti. So‘rov va kalit sonlarini juft-juft ko‘paytirib qo‘shing'], true,
      d.dk > 1 ? [R`, затем разделите на $\sqrt{d_k}$.`, R`, then divide by $\sqrt{d_k}$.`, R`, keyin $\sqrt{d_k}$ ga bo‘ling.`] : ['.', '.', '.'])),
    attn: hpick((s) => add(['Возьмите экспоненту каждой оценки строки и разделите на сумму экспонент этой же строки.', 'Take the exponential of every score of the row and divide by the sum of the exponentials of the same row.', 'Satrning har bir bahosi eksponentasini oling va shu satr eksponentalari yig‘indisiga bo‘ling.'],
      s.mask === 'causal', [' В сумму входят только видимые позиции.', ' The sum contains only the visible positions.', ' Yig‘indiga faqat ko‘rinadigan pozitsiyalar kiradi.'])),
    head: [R`Каждое значение $v_j$ умножьте на вес $\alpha_{ij}$ и сложите по всем видимым $j$. Проверка: результат лежит между наименьшим и наибольшим значением.`, R`Multiply every value $v_j$ by the weight $\alpha_{ij}$ and add over all visible $j$. A check: the result lies between the smallest and the largest value.`, R`Har bir $v_j$ qiymatni $\alpha_{ij}$ vaznga ko‘paytiring va ko‘rinadigan barcha $j$ bo‘yicha qo‘shing. Tekshiruv: natija eng kichik va eng katta qiymat orasida yotadi.`],
    mix: hpick((s, d) => (d.nH > 1
      ? [R`Сначала поставьте рядом числа головы A и головы B, затем эту строку умножьте на столбец $W^{O}$.`, R`First place the numbers of head A and head B side by side, then multiply this row by a column of $W^{O}$.`, R`Avval A bosh va B bosh sonlarini yonma-yon qo‘ying, keyin bu satrni $W^{O}$ ustuniga ko‘paytiring.`]
      : [R`Строка выхода внимания на столбец $W^{O}$.`, R`The row of the attention output times a column of $W^{O}$.`, R`Diqqat chiqishi satri $W^{O}$ ustuniga.`])),
    resA: ['Прибавьте к выходу внимания вход той же позиции — до нормализации.', 'Add the input of the same position to the attention output — before the normalization.', 'Diqqat chiqishiga shu pozitsiya kirishini qo‘shing — normallashdan oldin.'],
    ffn1: hpick((s) => add([R`Строка на столбец $W^{1}$ плюс сдвиг, затем `, R`The row times a column of $W^{1}$ plus the bias, then `, R`Satr $W^{1}$ ustuniga plyus siljish, keyin `], true, PHI[s.ffn.act].map((t) => t + '.'))),
    ffn2: [R`Числа скрытого слоя (после активации) на столбец $W^{2}$ плюс сдвиг.`, R`The numbers of the hidden layer (after the activation) times a column of $W^{2}$ plus the bias.`, R`Yashirin qatlam sonlari (aktivatsiyadan keyin) $W^{2}$ ustuniga plyus siljish.`],
    resB: ['Прибавьте к выходу FFN то, что шло по остаточной связи.', 'Add what came along the residual connection to the FFN output.', 'FFN chiqishiga qoldiq bog‘lanish bo‘ylab kelganini qo‘shing.'],
    out: hpick((s, d) => add(d.mean
      ? [R`Сначала усредните строки позиций, затем умножьте среднюю строку на столбец $W^{U}$ и прибавьте $b^{U}$`, R`First average the rows of the positions, then multiply the mean row by a column of $W^{U}$ and add $b^{U}$`, R`Avval pozitsiyalar satrlarini o‘rtachalang, keyin o‘rtacha satrni $W^{U}$ ustuniga ko‘paytirib, $b^{U}$ ni qo‘shing`]
      : [R`Числа строки на столбец $W^{U}$ плюс $b^{U}$`, R`The numbers of the row times a column of $W^{U}$ plus $b^{U}$`, R`Satr sonlari $W^{U}$ ustuniga plyus $b^{U}$`],
    true, { id: [' — выход линейный, это уже ответ.', ' — the output is linear, this is already the answer.', ' — chiqish chiziqli, bu allaqachon javob.'], sig: [', затем сигмоида.', ', then the sigmoid.', ', keyin sigmoida.'], softmax: [', затем softmax по всем выходам.', ', then softmax over all outputs.', ', keyin barcha chiqishlar bo‘yicha softmax.'] }[s.out])),
    loss: ['Ответ сети минус правильный, затем формула потерь из условия.', 'The network’s answer minus the correct one, then the loss formula of the problem.', 'Tarmoq javobi minus to‘g‘risi, keyin shartdagi yo‘qotish formulasi.'],
    dout: [R`Из ответа сети вычтите правильный. Знак покажет, завышен ответ или занижен.`, R`Subtract the correct answer from the network’s one. The sign shows whether the answer is too high or too low.`, R`Tarmoq javobidan to‘g‘risini ayiring. Ishora javob ortiq yoki kamligini ko‘rsatadi.`],
    gradU: [R`Число, которое умножал вес, на $\delta^{\circ}$ своего выхода; у сдвига множитель 1.`, R`The number the weight multiplied, times $\delta^{\circ}$ of its output; the bias has factor 1.`, R`Vazn ko‘paytirgan son o‘z chiqishining $\delta^{\circ}$ iga; siljishda ko‘paytuvchi 1.`],
    backMean: [R`Строка матрицы $W^{U}$ на ошибки выходов $\delta^{\circ}$.`, R`A row of $W^{U}$ times the output errors $\delta^{\circ}$.`, R`$W^{U}$ satri $\delta^{\circ}$ chiqish xatolariga.`],
    backNormB: normBackHint, backNormA: normBackHint,
    backResB: ['Соберите вклады всех, кто читал эту строку: у каждого — его градиент на локальную производную.', 'Collect the contributions of everyone who read this row: for each — its gradient times the local derivative.', 'Bu satrni o‘qiganlarning barcha hissalarini yig‘ing: har birida — uning gradiyenti mahalliy hosilaga.'],
    backFfn: hpick((s) => (s.ffn.act === 'relu'
      ? [R`Строка $W^{2}$ на градиент выхода FFN; затем множитель: 1, если $z > 0$, иначе 0.`, R`A row of $W^{2}$ times the gradient of the FFN output; then the factor: 1 if $z > 0$, otherwise 0.`, R`$W^{2}$ satri FFN chiqishi gradiyentiga; keyin ko‘paytuvchi: $z > 0$ bo‘lsa 1, aks holda 0.`]
      : add([R`Строка $W^{2}$ на градиент выхода FFN; затем производная $z\,\sigma(cz)$: $\sigma(cz) + cz\,\sigma(cz)\bigl(1 - \sigma(cz)\bigr)$.`, R`A row of $W^{2}$ times the gradient of the FFN output; then the derivative of $z\,\sigma(cz)$: $\sigma(cz) + cz\,\sigma(cz)\bigl(1 - \sigma(cz)\bigr)$.`, R`$W^{2}$ satri FFN chiqishi gradiyentiga; keyin $z\,\sigma(cz)$ hosilasi: $\sigma(cz) + cz\,\sigma(cz)\bigl(1 - \sigma(cz)\bigr)$.`], true,
        s.ffn.act === 'gelu' ? [R` Здесь $c = 1{,}702$.`, R` Here $c = 1.702$.`, R` Bu yerda $c = 1{,}702$.`] : [' Здесь $c = 1$.', ' Here $c = 1$.', ' Bu yerda $c = 1$.']))),
    gradF: ['Для каждой позиции: вход веса на градиент его выхода. Затем сложите по позициям.', 'For every position: the input of the weight times the gradient of its output. Then add over positions.', 'Har pozitsiya uchun: vazn kirishi uning chiqishi gradiyentiga. Keyin pozitsiyalar bo‘yicha qo‘shing.'],
    backResA: ['Посмотрите, кто читал эту строку: остаточная связь (множитель 1), FFN или нормализация, выходной слой. Сложите все вклады.', 'See who read this row: the residual connection (factor 1), the FFN or the normalization, the output layer. Add all contributions.', 'Bu satrni kim o‘qiganini ko‘ring: qoldiq bog‘lanish (ko‘paytuvchi 1), FFN yoki normallash, chiqish qatlami. Barcha hissalarni qo‘shing.'],
    gradO: ['Число строки голов на градиент выхода внимания; позиций несколько — сложите.', 'A number of the row of heads times the gradient of the attention output; with several positions, add up.', 'Boshlar satri soni diqqat chiqishi gradiyentiga; pozitsiya bir nechta bo‘lsa, qo‘shing.'],
    backMix: hpick((s, d) => add([R`Строка $W^{O}$ на градиент выхода внимания.`, R`A row of $W^{O}$ times the gradient of the attention output.`, R`$W^{O}$ satri diqqat chiqishi gradiyentiga.`], d.nH > 1, [R` Первые строки $W^{O}$ — голова A, следующие — голова B.`, R` The first rows of $W^{O}$ belong to head A, the next ones — to head B.`, R` $W^{O}$ ning birinchi satrlari — A bosh, keyingilari — B bosh.`])),
    backSoft: [R`Сначала $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$ — значение $v_j$ на градиент выхода внимания. Затем среднее $\overline g_i$ с весами $\alpha$, затем $\alpha_{ij}(g_{ij} - \overline g_i)$. Проверка: сумма по строке равна нулю.`, R`First $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$ — the value $v_j$ times the gradient of the attention output. Then the mean $\overline g_i$ with the weights $\alpha$, then $\alpha_{ij}(g_{ij} - \overline g_i)$. A check: the row adds up to zero.`, R`Avval $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$ — $v_j$ qiymat diqqat chiqishi gradiyentiga. Keyin $\alpha$ vaznlar bilan $\overline g_i$ o‘rtacha, keyin $\alpha_{ij}(g_{ij} - \overline g_i)$. Tekshiruv: satr yig‘indisi nolga teng.`],
    backQkv: hpick((s, d) => add([R`Для $q_i$ — сумма по ключам, для $k_j$ — сумма по запросам, для $v_j$ — сумма по запросам с весами $\alpha_{ij}$.`, R`For $q_i$ — a sum over keys, for $k_j$ — a sum over queries, for $v_j$ — a sum over queries with the weights $\alpha_{ij}$.`, R`$q_i$ uchun — kalitlar bo‘yicha, $k_j$ uchun — so‘rovlar bo‘yicha, $v_j$ uchun — $\alpha_{ij}$ vaznlar bilan so‘rovlar bo‘yicha yig‘indi.`], d.dk > 1, [R` У запроса и ключа не забудьте $\frac{1}{\sqrt{d_k}}$.`, R` For the query and the key do not forget $\frac{1}{\sqrt{d_k}}$.`, R` So‘rov va kalitda $\frac{1}{\sqrt{d_k}}$ ni unutmang.`])),
    gradP: hpick((s, d) => add([R`Элемент $w_{ij}$ умножал $i$-е число строки входа и попадал в $j$-е число запроса (ключа, значения). Умножьте вход на градиент и сложите по позициям.`, R`The element $w_{ij}$ multiplied the $i$-th number of the input row and went into the $j$-th number of the query (key, value). Multiply the input by the gradient and add over positions.`, R`$w_{ij}$ element kirish satrining $i$-sonini ko‘paytirib, so‘rovning (kalit, qiymatning) $j$-soniga tushgan. Kirishni gradiyentga ko‘paytiring va pozitsiyalar bo‘yicha qo‘shing.`], d.cross, [R` Для $W^{K}$ и $W^{V}$ вход — строки памяти.`, R` For $W^{K}$ and $W^{V}$ the input is the rows of the memory.`, R` $W^{K}$ va $W^{V}$ uchun kirish — xotira satrlari.`])),
    updU: updHint, updF: updHint, updO: updHint, updP: updHint,
  });

  /* =================================================================================
   * Узнаваемые ошибки
   * ================================================================================= */
  const WRONG = tr3({
    tfRowCol: [R`Взята строка матрицы, а нужен столбец: строка позиции умножается на столбец $W$.`, R`A row of the matrix was taken, but a column is needed: the row of the position is multiplied by a column of $W$.`, R`Matritsa satri olingan, ustuni kerak: pozitsiya satri $W$ ustuniga ko‘paytiriladi.`],
    tfWrongW: [R`Не та матрица: у запроса, ключа и значения свои $W^{Q}$, $W^{K}$, $W^{V}$.`, R`The wrong matrix: the query, the key and the value have their own $W^{Q}$, $W^{K}$, $W^{V}$.`, R`Matritsa boshqa: so‘rov, kalit va qiymatning o‘z $W^{Q}$, $W^{K}$, $W^{V}$ i bor.`],
    tfCrossX: [R`В перекрёстном внимании ключи и значения считаются от памяти кодировщика, а не от входа $X$.`, R`In cross-attention the keys and values are computed from the encoder memory, not from the input $X$.`, R`Kesishgan diqqatda kalitlar va qiymatlar $X$ kirishdan emas, kodlovchi xotirasidan hisoblanadi.`],
    tfNoPos: ['Забыта позиция: к эмбеддингу прибавляется вектор места.', 'The position is missing: the vector of the place is added to the embedding.', 'Pozitsiya unutilgan: embeddingga o‘rin vektori qo‘shiladi.'],
    tfPosMul: ['Эмбеддинг и позиция складываются, а не перемножаются.', 'The embedding and the position are added, not multiplied.', 'Embedding va pozitsiya ko‘paytirilmaydi, qo‘shiladi.'],
    tfNoScale: [R`Забыт делитель $\sqrt{d_k}$.`, R`The divisor $\sqrt{d_k}$ is missing.`, R`$\sqrt{d_k}$ bo‘luvchi unutilgan.`],
    tfDk: [R`Делить нужно на $\sqrt{d_k}$, а не на $d_k$.`, R`Divide by $\sqrt{d_k}$, not by $d_k$.`, R`$d_k$ ga emas, $\sqrt{d_k}$ ga bo‘lish kerak.`],
    tfSwap: [R`Индексы переставлены: $s_{ij}$ — запрос позиции $i$ на ключ позиции $j$.`, R`The indices are swapped: $s_{ij}$ is the query of position $i$ times the key of position $j$.`, R`Indekslar almashgan: $s_{ij}$ — $i$-pozitsiya so‘rovi $j$-pozitsiya kalitiga.`],
    tfQV: ['Запрос сравнивают с ключом, а не со значением.', 'The query is compared with the key, not with the value.', 'So‘rov qiymat bilan emas, kalit bilan solishtiriladi.'],
    tfMask: ['В знаменатель попали будущие позиции: маска убирает их ещё до softmax.', 'Future positions got into the denominator: the mask removes them before softmax.', 'Maxrajga kelajak pozitsiyalar tushib qolgan: niqob ularni softmaxdan oldin olib tashlaydi.'],
    tfCol: ['Softmax взят по столбцу, а нужен по строке: доли одного запроса.', 'Softmax was taken over a column, but a row is needed: the shares of one query.', 'Softmax ustun bo‘yicha olingan, satr bo‘yicha kerak: bitta so‘rov ulushlari.'],
    tfLin: ['Это оценка, делённая на сумму оценок. Softmax сначала берёт экспоненту.', 'This is the score divided by the sum of the scores. Softmax takes the exponential first.', 'Bu bahoning baholar yig‘indisiga nisbati. Softmax avval eksponenta oladi.'],
    tfNoSum: ['Это только экспонента: разделите её на сумму экспонент строки.', 'This is only the exponential: divide it by the sum of the exponentials of the row.', 'Bu faqat eksponenta: uni satr eksponentalari yig‘indisiga bo‘ling.'],
    tfMean: [R`Это обычное среднее значений; нужно взвешенное — с весами $\alpha_{ij}$.`, R`This is the plain mean of the values; a weighted one is needed — with the weights $\alpha_{ij}$.`, R`Bu qiymatlarning oddiy o‘rtachasi; $\alpha_{ij}$ vaznlar bilan vaznlisi kerak.`],
    tfHK: ['Взяты ключи, а выход внимания собирается из значений $V$.', 'The keys were taken, but the attention output is gathered from the values $V$.', 'Kalitlar olingan, diqqat chiqishi esa $V$ qiymatlardan yig‘iladi.'],
    tfHS: [R`Взяты оценки $s_{ij}$ до softmax; нужны веса $\alpha_{ij}$.`, R`The scores $s_{ij}$ before softmax were taken; the weights $\alpha_{ij}$ are needed.`, R`Softmaxgacha $s_{ij}$ baholar olingan; $\alpha_{ij}$ vaznlar kerak.`],
    tfOneHead: ['Учтена только голова A: в строку голов входят обе.', 'Only head A is counted: both heads are in the row.', 'Faqat A bosh hisobga olingan: satrga ikkalasi kiradi.'],
    tfNoRes: ['Забыта остаточная связь: прибавьте то, что вошло в подслой.', 'The residual connection is missing: add what went into the sublayer.', 'Qoldiq bog‘lanish unutilgan: qatlamchaga kirganini qo‘shing.'],
    tfNoMean: ['Забыт делитель: в среднем каждое число делится на их количество.', 'The divisor is missing: in a mean every number is divided by their count.', 'Bo‘luvchi unutilgan: o‘rtachada har bir son ularning soniga bo‘linadi.'],
    tfVar: ['Это средний квадрат — извлеките корень.', 'This is the mean square — take the square root.', 'Bu kvadratlar o‘rtachasi — ildiz chiqaring.'],
    tfBessel: [R`Вы разделили на $d - 1$, а нормализация делит на $d$.`, R`You divided by $d - 1$, but the normalization divides by $d$.`, R`Siz $d - 1$ ga bo‘ldingiz, normallash esa $d$ ga bo‘ladi.`],
    tfRmsN: [R`Забыто деление на $d$: нужен корень из среднего квадрата, а не из суммы квадратов.`, R`The division by $d$ is missing: take the root of the mean square, not of the sum of squares.`, R`$d$ ga bo‘lish unutilgan: kvadratlar yig‘indisining emas, o‘rtacha kvadratning ildizi kerak.`],
    tfNoMu: [R`Забыто вычесть среднее $\mu$.`, R`The mean $\mu$ was not subtracted.`, R`$\mu$ o‘rtachani ayirish unutilgan.`],
    tfNoSd: [R`Осталось разделить на $\sigma$.`, R`It remains to divide by $\sigma$.`, R`$\sigma$ ga bo‘lish qoldi.`],
    tfRelu: ['Это ReLU. В условии другая активация: она пропускает и небольшую долю отрицательных чисел.', 'This is ReLU. The problem has another activation: it also lets through a small share of negative numbers.', 'Bu ReLU. Shartda boshqa aktivatsiya: u manfiy sonlarning ham kichik ulushini o‘tkazadi.'],
    tfGate: [R`Это только «вентиль» $\sigma(\cdot)$ — умножьте его на $z$.`, R`This is only the “gate” $\sigma(\cdot)$ — multiply it by $z$.`, R`Bu faqat «ventil» $\sigma(\cdot)$ — uni $z$ ga ko‘paytiring.`],
    tfFz: ['Взяты суммы $z$; во второй слой FFN идут числа после активации.', 'The sums $z$ were taken; the numbers after the activation go into the second FFN layer.', '$z$ yig‘indilar olingan; FFN ning ikkinchi qatlamiga aktivatsiyadan keyingi sonlar kiradi.'],
    tfLastTok: ['Это число последней позиции; в условии ответ читают со среднего.', 'This is the number of the last position; the problem reads the answer from the mean.', 'Bu oxirgi pozitsiya soni; shartda javob o‘rtachadan o‘qiladi.'],
    tfRawX: ['Взят вход позиции — до внимания. Выходной слой читает то, что получилось после всего блока.', 'The input of the position was taken — before attention. The output layer reads what came out of the whole block.', 'Pozitsiya kirishi olingan — diqqatdan oldingi. Chiqish qatlami butun blokdan keyin chiqqanini o‘qiydi.'],
    tfLmean: ['Это среднее по позициям, а по условию потери складываются.', 'This is the mean over positions, but in the problem the losses add up.', 'Bu pozitsiyalar bo‘yicha o‘rtacha, shartda esa yo‘qotishlar qo‘shiladi.'],
    tfLlast: ['Это потери только последней позиции; $L$ — сумма по всем.', 'This is the loss of the last position only; $L$ is the sum over all.', 'Bu faqat oxirgi pozitsiya yo‘qotishi; $L$ — barchasi bo‘yicha yig‘indi.'],
    tfOnePos: ['Учтена одна позиция. Матрица общая для всех — сложите вклады каждой.', 'Only one position is counted. The matrix is shared by all — add the contribution of each.', 'Bitta pozitsiya hisobga olingan. Matritsa barchasi uchun umumiy — har birining hissasini qo‘shing.'],
    tfMeanPos: ['Это среднее по позициям, а градиент общей матрицы — сумма вкладов.', 'This is the mean over positions, but the gradient of a shared matrix is the sum of the contributions.', 'Bu pozitsiyalar bo‘yicha o‘rtacha, umumiy matritsa gradiyenti esa hissalar yig‘indisi.'],
    tfGwK: [R`На градиент умножен запрос или ключ; матрицы $W^{Q}$, $W^{K}$, $W^{V}$ умножали строку входа.`, R`The gradient was multiplied by a query or a key; the matrices $W^{Q}$, $W^{K}$, $W^{V}$ multiplied the input row.`, R`Gradiyent so‘rov yoki kalitga ko‘paytirilgan; $W^{Q}$, $W^{K}$, $W^{V}$ matritsalar kirish satrini ko‘paytirgan.`],
    tfOnlySkip: ['Учтена только остаточная связь. Эту же строку читает и подслой — прибавьте его вклад.', 'Only the residual connection is counted. The sublayer reads the same row too — add its contribution.', 'Faqat qoldiq bog‘lanish hisobga olingan. Bu satrni qatlamcha ham o‘qiydi — uning hissasini qo‘shing.'],
    tfNoSkip: ['Забыт путь по остаточной связи: у него множитель 1.', 'The path along the residual connection is missing: its factor is 1.', 'Qoldiq bog‘lanish yo‘li unutilgan: uning ko‘paytuvchisi 1.'],
    tfNormOnly: [R`Учтён только прямой путь: число меняет ещё и $\sigma$ (а в LayerNorm — и $\mu$) всей строки.`, R`Only the direct path is counted: the number also changes $\sigma$ (and in LayerNorm $\mu$) of the whole row.`, R`Faqat to‘g‘ridan to‘g‘ri yo‘l hisobga olingan: son butun satrning $\sigma$ sini (LayerNormda $\mu$ ni ham) o‘zgartiradi.`],
    tfSkipNorm: ['Градиент перенесён через нормализацию без изменений, а она делит и меняет всю строку.', 'The gradient was carried through the normalization unchanged, but it divides and changes the whole row.', 'Gradiyent normallash orqali o‘zgarishsiz o‘tkazilgan, u esa bo‘ladi va butun satrni o‘zgartiradi.'],
    tfOneKey: ['Учтён один ключ. Запрос сравнивали со всеми видимыми — сложите вклады.', 'Only one key is counted. The query was compared with all visible ones — add the contributions.', 'Bitta kalit hisobga olingan. So‘rov barcha ko‘rinadiganlar bilan solishtirilgan — hissalarni qo‘shing.'],
    tfOneQuery: ['Учтён один запрос. На эту позицию смотрели и другие — сложите их вклады.', 'Only one query is counted. Other positions looked at this one too — add their contributions.', 'Bitta so‘rov hisobga olingan. Bu pozitsiyaga boshqalar ham qaragan — hissalarini qo‘shing.'],
    tfDiag: [R`Взята только производная «сама по себе» $\alpha(1 - \alpha)$. Оценка меняет все веса строки, поэтому вычитается среднее $\overline g$.`, R`Only the “own” derivative $\alpha(1 - \alpha)$ was taken. A score changes all weights of the row, so the mean $\overline g$ is subtracted.`, R`Faqat «o‘z» hosilasi $\alpha(1 - \alpha)$ olingan. Baho satrning barcha vaznlarini o‘zgartiradi, shuning uchun $\overline g$ o‘rtacha ayiriladi.`],
    tfNoA: [R`Осталось умножить на вес $\alpha_{ij}$.`, R`It remains to multiply by the weight $\alpha_{ij}$.`, R`$\alpha_{ij}$ vaznga ko‘paytirish qoldi.`],
    tfSkipSoft: [R`Это $\frac{\partial L}{\partial\alpha}$ — градиент до прохода через softmax.`, R`This is $\frac{\partial L}{\partial\alpha}$ — the gradient before passing through softmax.`, R`Bu $\frac{\partial L}{\partial\alpha}$ — softmax orqali o‘tishdan oldingi gradiyent.`],
    tfMeanG: [R`Среднее берётся с весами $\alpha$, а не поровну.`, R`The mean is taken with the weights $\alpha$, not equally.`, R`O‘rtacha teng emas, $\alpha$ vaznlar bilan olinadi.`],
    gwNoX: ['Это градиент сдвига; для веса умножьте на число, которое вес умножал.', 'This is the gradient of the bias; for a weight multiply by the number the weight multiplied.', 'Bu siljish gradiyenti; vazn uchun vazn ko‘paytirgan songa ko‘paytiring.'],
    transpose: ['Индексы перепутаны: первый индекс веса — номер входа, второй — номер выхода.', 'The indices are swapped: the first index of the weight is the input number, the second — the output number.', 'Indekslar almashgan: vaznning birinchi indeksi — kirish raqami, ikkinchisi — chiqish raqami.'],
  });
  const CAT_OF = {
    tfRowCol: 'matrix', tfWrongW: 'matrix', tfSwap: 'matrix', tfQV: 'matrix', tfOneHead: 'matrix',
    tfCrossX: 'local', tfNoPos: 'local', tfPosMul: 'local', tfMean: 'local', tfHK: 'local', tfNoRes: 'local', tfLastTok: 'local', tfRawX: 'local',
    tfNoScale: 'softmax', tfDk: 'softmax', tfMask: 'softmax', tfCol: 'softmax', tfLin: 'softmax', tfNoSum: 'softmax', tfHS: 'softmax', tfDiag: 'softmax', tfNoA: 'softmax', tfSkipSoft: 'softmax', tfMeanG: 'softmax',
    tfNoMean: 'step', tfVar: 'step', tfBessel: 'step', tfRmsN: 'step', tfNoMu: 'step', tfNoSd: 'step', tfSkipNorm: 'step',
    tfRelu: 'act', tfGate: 'act', tfFz: 'act', tfLmean: 'loss', tfLlast: 'loss', tfGwK: 'weight',
    tfOnePos: 'fork', tfMeanPos: 'fork', tfOnlySkip: 'fork', tfNoSkip: 'fork', tfNormOnly: 'fork', tfOneKey: 'fork', tfOneQuery: 'fork',
  };
  const CAT_TEXT = tr3({
    fork: [['сумма вкладов: остаточная связь, позиции, запросы', 'Больше задач с остаточными связями и ответом на каждой позиции, где градиент складывается из нескольких путей.'], ['sums of contributions: residuals, positions, queries', 'More problems with residual connections and an answer at every position, where the gradient adds up over several paths.'], ['hissalar yig‘indisi: qoldiq bog‘lanish, pozitsiyalar, so‘rovlar', 'Gradiyent bir nechta yo‘ldan yig‘iladigan, qoldiq bog‘lanishli va har pozitsiyada javobli masalalar ko‘proq.']],
    local: [['что куда идёт: запрос, ключ, значение, поправка', 'Больше задач на прямой проход внимания: позиции, перекрёстное внимание, остаточная связь.'], ['what goes where: query, key, value, correction', 'More problems on the forward pass of attention: positions, cross-attention, residual connection.'], ['nima qayerga ketadi: so‘rov, kalit, qiymat, tuzatma', 'Diqqatning to‘g‘ri o‘tishiga masalalar ko‘proq: pozitsiyalar, kesishgan diqqat, qoldiq bog‘lanish.']],
    matrix: [['матрицы: какая и в каком порядке', 'Больше задач с d_k = 2 и двумя головами, где важны индексы и порядок умножения.'], ['matrices: which one and in what order', 'More problems with d_k = 2 and two heads, where the indices and the order of multiplication matter.'], ['matritsalar: qaysi biri va qanday tartibda', 'Indekslar va ko‘paytirish tartibi muhim bo‘lgan, d_k = 2 va ikki boshli masalalar ko‘proq.']],
    weight: [['градиент веса: на что умножать', 'Больше задач на градиенты W^Q, W^K и W^V.'], ['weight gradient: what to multiply by', 'More problems on the gradients of W^Q, W^K and W^V.'], ['vazn gradiyenti: nimaga ko‘paytirish', 'W^Q, W^K va W^V gradiyentlariga masalalar ko‘proq.']],
    act: [['активация в FFN', 'Больше задач с FFN: ReLU, GELU и SiLU.'], ['the activation in the FFN', 'More problems with an FFN: ReLU, GELU and SiLU.'], ['FFN dagi aktivatsiya', 'FFN li masalalar ko‘proq: ReLU, GELU va SiLU.']],
    step: [['нормализация и шаг обучения', 'Больше задач с LayerNorm и RMSNorm — прямой и обратный проход через них — и с шагом обучения.'], ['normalization and the training step', 'More problems with LayerNorm and RMSNorm — forward and backward through them — and with a training step.'], ['normallash va o‘qitish qadami', 'LayerNorm va RMSNorm li — ular orqali to‘g‘ri va teskari o‘tish — hamda o‘qitish qadamli masalalar ko‘proq.']],
    softmax: [['softmax внимания: масштаб, маска, обратный проход', 'Больше задач на веса внимания: деление на √d_k, причинная маска и градиент через softmax.'], ['the softmax of attention: scale, mask, backward pass', 'More problems on the attention weights: division by √d_k, the causal mask and the gradient through softmax.'], ['diqqat softmaxi: masshtab, niqob, teskari o‘tish', 'Diqqat vaznlariga masalalar ko‘proq: √d_k ga bo‘lish, sababiy niqob va softmax orqali gradiyent.']],
  });

  const VERR = tr3({
    transformer: [
      'трансформер: x — 2–4 строки (токены) по d чисел (d ≤ 4); heads — 1–2 головы, у каждой матрицы Q, K, V размера d × d_k (d_k ≤ 3; в перекрёстном внимании K и V — по ширине mem); O — пусто или (головы·d_k) строк; остаточная связь требует, чтобы ширина выхода внимания равнялась d; LayerNorm — не меньше 3 чисел в строке, RMSNorm — не меньше 2; ffn: W1, b1, W2, b2 согласованных размеров, act relu | gelu | silu; U, bU — под ширину выхода; пары out и loss: id + mse, sig + bce, softmax + ce; y — одна строка (last, mean) или T строк (all); не больше 60 параметров',
      'transformer: x — 2–4 rows (tokens) of d numbers (d ≤ 4); heads — 1–2 heads, each with matrices Q, K, V of size d × d_k (d_k ≤ 3; in cross-attention K and V match the width of mem); O — empty or (heads·d_k) rows; a residual connection needs the width of the attention output to equal d; LayerNorm needs at least 3 numbers in a row, RMSNorm at least 2; ffn: W1, b1, W2, b2 of matching sizes, act relu | gelu | silu; U, bU match the output width; pairs of out and loss: id + mse, sig + bce, softmax + ce; y — one row (last, mean) or T rows (all); at most 60 parameters',
      'transformer: x — d sondan (d ≤ 4) 2–4 satr (token); heads — 1–2 bosh, har birida d × d_k o‘lchamli Q, K, V matritsalar (d_k ≤ 3; kesishgan diqqatda K va V mem kengligiga mos); O — bo‘sh yoki (boshlar·d_k) satr; qoldiq bog‘lanish diqqat chiqishi kengligi d ga teng bo‘lishini talab qiladi; LayerNorm — satrda kamida 3 son, RMSNorm — kamida 2; ffn: W1, b1, W2, b2 o‘lchamlari mos, act relu | gelu | silu; U, bU — chiqish kengligiga mos; out va loss juftlari: id + mse, sig + bce, softmax + ce; y — bitta satr (last, mean) yoki T satr (all); ko‘pi bilan 60 parametr',
    ],
  });
  const tables = { STR: {}, INTRO, HINT, NUDGE, WRONG, FHELP, VERR, CAT_OF, CAT_TEXT };
  LG.forEach((lg) => (tables.STR[lg] = { kinds: { transformer: T[lg].kind }, kindsDesc: { transformer: T[lg].kindDesc }, tf: tfOf(lg) }));

  /* =================================================================================
   * Условие, разбор шага, памятка, итог
   * ================================================================================= */
  const cells = (M, nt, lang, d = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((a) => nt(a, lang, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
  const matT = (M, nt, lang, d) => (M.length === 1 && M[0].length === 1 ? nt(M[0][0], lang, d) : cells(M, nt, lang, d));
  const rowT = (v, nt, lang, d) => (v.length === 1 ? nt(v[0], lang, d) : cells([v], nt, lang, d));
  /** Знак препинания после формулы — внутрь неё: иначе он уходит на новую строку. */
  const tight = (text) => text.replace(/\$([^$]+)\$([,.;])/g, (_, f, c) => '$' + f + c + '$');
  /** Формула внимания задачи одной строкой. */
  function netFormula(s, d) {
    const X = s.norm !== 'none' && s.place === 'pre' ? R`\tilde X` : 'X';
    const C = d.cross ? 'C' : X;
    return 'Q = ' + X + 'W^{Q},\\quad K = ' + C + 'W^{K},\\quad V = ' + C + 'W^{V},\\quad H = ' + R`\operatorname{softmax}\!\Bigl(\frac{QK^{\mathsf T}}{\sqrt{d_k}}\Bigr)V`;
  }
  function statement(p, lang, K) {
    const s = p.transformer;
    const lg = L3(lang);
    const X = T[lg];
    const d = dims(s);
    const N = runOf(p, 0)[0].N;
    const nt = K.ntex;
    const extra = [];
    const a = [X.tokens(d.T) + ', ' + X.dim + ' $d = ' + d.d + '$', (d.cross ? X.cross(d.S) : X.self) + ', ' + X.heads(d.nH) + ', $d_k = ' + d.dk + '$'];
    if (!d.cross) a.push(s.mask === 'causal' ? X.causal : X.full);
    a.push(s.res ? X.res : X.noRes);
    if (s.norm !== 'none') a.push(X[s.norm] + ' ' + X[s.place]);
    if (s.ffn) a.push(X.ffn + ' $' + d.f + '$ (' + ACT_NAME[s.ffn.act] + ')');
    a.push(X.out + ' $' + d.nO + '$ (' + OUT_NAME[lg][s.out] + ')', d.all ? X.each : d.mean ? X.mean : X.last);
    extra.push(X.arch + ': ' + a.join('; ') + '. ' + X.lossL + ': ' + (d.nO === 1 ? LOSS_NAME[lg][s.loss].replace(R`\sum_i(\hat y_i - y_i)^2`, R`(\hat y - y)^2`) : LOSS_NAME[lg][s.loss]) + '.');
    const lab = (k, n) => {
      const l = s.labels && s.labels[k] ? s.labels[k].slice(0, n).filter(Boolean) : [];
      return l.length ? ' (' + l.join(', ') + ')' : '';
    };
    const dat = s.pos ? [X.emb + ' ${E = ' + matT(s.x, nt, lang) + '}$' + lab('x', d.T), X.posL + ' ${P = ' + matT(s.pos, nt, lang) + '}$'] : ['${X = ' + matT(s.x, nt, lang) + '}$' + lab('x', d.T)];
    if (d.cross) dat.push(X.mem + ' ${C = ' + matT(s.mem, nt, lang) + '}$' + lab('m', d.S));
    dat.push((d.all ? X.targets : X.target) + ' ${' + (d.all ? 'Y = ' + matT(s.y, nt, lang) : (d.nO > 1 ? R`\mathbf y` : 'y') + ' = ' + rowT(s.y[0], nt, lang)) + '}$' + lab('y', d.nO));
    dat.push(X.step + ' $\\eta = ' + nt(s.eta, lang) + '$');
    extra.push(X.data + ': ' + dat.join('; ') + '.');
    const par = [];
    s.heads.forEach((H, h) => ['Q', 'K', 'V'].forEach((m) => par.push([N.W(m + HN[h], 0), matT(H[m], nt, lang)])));
    if (s.O) par.push([N.W('O', 0), matT(s.O, nt, lang)]);
    if (s.ffn) par.push([N.W('W1', 0), matT(s.ffn.W1, nt, lang)], [N.W('b1', 0), rowT(s.ffn.b1, nt, lang)], [N.W('W2', 0), matT(s.ffn.W2, nt, lang)], [N.W('b2', 0), rowT(s.ffn.b2, nt, lang)]);
    par.push([N.W('U', 0), matT(s.U, nt, lang)], [N.W('bU', 0), rowT(s.bU, nt, lang)]);
    extra.push(X.start + ': ' + par.map(([u, b]) => '${' + u + ' = ' + b + '}$').join(', ') + '.');
    const notes = [];
    if (!s.O) notes.push(X.noO);
    if (s.norm !== 'none') notes.push(X.normNote);
    if (s.ffn && s.ffn.act === 'gelu') notes.push(X.geluNote);
    if (s.ffn && s.ffn.act === 'silu') notes.push(X.siluNote);
    extra.push(notes.concat(X.embFix).join(' '));
    return { formula: netFormula(s, d), short: 'Transformer ' + archShort(s), task: X.task(s.steps), extra: extra.map(tight) };
  }
  const EXPL = tr3({
    px: [() => 'Теперь порядок токенов записан в самих числах.', () => 'Now the order of the tokens is written in the numbers themselves.', () => 'Endi tokenlar tartibi sonlarning o‘zida yozilgan.'],
    nx: [() => 'Строки приведены к одному масштабу.', () => 'The rows are brought to one scale.', () => 'Satrlar bitta masshtabga keltirildi.'],
    qkv: [() => 'Дальше позиции общаются только через эти числа.', () => 'From here on the positions talk only through these numbers.', () => 'Endi pozitsiyalar faqat shu sonlar orqali muloqot qiladi.'],
    score: [(x) => 'Наибольшая оценка — ' + x + ': в своей строке этот ключ получит больше всего внимания.', (x) => 'The largest score is ' + x + ': in its row this key will get the most attention.', (x) => 'Eng katta baho — ' + x + ': o‘z satrida bu kalit eng ko‘p diqqat oladi.'],
    attn: [(i, j, v) => 'Позиция ' + i + ' сильнее всего смотрит на строку ' + j + ' (вес ' + v + ').', (i, j, v) => 'Position ' + i + ' looks most of all at row ' + j + ' (weight ' + v + ').', (i, j, v) => i + '-pozitsiya eng ko‘p ' + j + '-satrga qaraydi (vazn ' + v + ').'],
    head: [() => R`Это и есть внимание: информация видимых строк собралась в одну — в долях $\alpha$.`, () => R`This is attention itself: the information of the visible rows is gathered into one — in the shares $\alpha$.`, () => R`Diqqatning o‘zi shu: ko‘rinadigan satrlar ma’lumoti $\alpha$ ulushlarda bittaga yig‘ildi.`],
    mix: [() => 'Находки внимания смешаны и переданы дальше.', () => 'The findings of attention are mixed and passed on.', () => 'Diqqat topganlari aralashtirildi va keyinga uzatildi.'],
    resA: [() => 'Исходная информация сохранилась, внимание лишь поправило её.', () => 'The original information is kept, attention only corrected it.', () => 'Asl ma’lumot saqlandi, diqqat uni faqat tuzatdi.'],
    normA: [() => 'Масштаб строки снова стандартный — следующему слою не важно, насколько велики были числа.', () => 'The scale of the row is standard again — the next layer does not care how large the numbers were.', () => 'Satr masshtabi yana standart — keyingi qatlam uchun sonlar qanchalik katta bo‘lgani muhim emas.'],
    ffn1: [() => 'Каждая позиция обработана отдельно одними и теми же нейронами.', () => 'Every position was processed separately by the same neurons.', () => 'Har pozitsiya bir xil neyronlar bilan alohida qayta ishlandi.'],
    ffn2: [() => 'Выход FFN готов.', () => 'The FFN output is ready.', () => 'FFN chiqishi tayyor.'],
    resB: [() => 'Это выход блока: в большой модели он стал бы входом следующего.', () => 'This is the output of the block: in a big model it would be the input of the next one.', () => 'Bu blok chiqishi: katta modelda u keyingisining kirishi bo‘lardi.'],
    normB: [() => 'Выход блока нормирован.', () => 'The output of the block is normalized.', () => 'Blok chiqishi normallandi.'],
    out: [(x) => 'Ответ сети: ' + x + '.', (x) => 'The network’s answer: ' + x + '.', (x) => 'Tarmoq javobi: ' + x + '.'],
    loss: [(x, dl) => 'Потери $' + x + '$.' + (dl === null ? '' : dl < 0 ? ' Меньше, чем до шага, — обучение идёт в нужную сторону.' : R` Больше, чем до шага: шаг $\eta$ слишком велик.`), (x, dl) => 'The loss is $' + x + '$.' + (dl === null ? '' : dl < 0 ? ' Smaller than before the step — training goes the right way.' : R` Larger than before the step: the step $\eta$ is too big.`), (x, dl) => 'Yo‘qotish $' + x + '$.' + (dl === null ? '' : dl < 0 ? ' Qadamdan oldingidan kichik — o‘qitish to‘g‘ri tomonga ketyapti.' : R` Qadamdan oldingidan katta: $\eta$ qadam juda katta.`)],
    dout: [() => 'Знак говорит, увеличивать или уменьшать каждый выход.', () => 'The sign tells whether to raise or lower each output.', () => 'Ishora har bir chiqishni oshirish yoki kamaytirishni aytadi.'],
    gradU: [() => 'Градиенты выходного слоя — как в обычной полносвязной сети.', () => 'The gradients of the output layer — as in an ordinary fully connected network.', () => 'Chiqish qatlami gradiyentlari — oddiy to‘liq bog‘langan tarmoqdagidek.'],
    backMean: [() => 'Дальше каждой позиции достанется одинаковая доля.', () => 'Next, every position gets an equal share.', () => 'Keyin har pozitsiyaga teng ulush tegadi.'],
    backNormB: [() => 'Ошибка прошла назад через нормализацию выхода блока.', () => 'The error passed back through the normalization of the block output.', () => 'Xato blok chiqishi normallashuvi orqali orqaga o‘tdi.'],
    backResB: [() => 'Этот градиент одинаков для FFN и для остаточной связи.', () => 'This gradient is the same for the FFN and for the residual connection.', () => 'Bu gradiyent FFN uchun ham, qoldiq bog‘lanish uchun ham bir xil.'],
    backFfn: [() => 'Нейрон FFN отвечает за ошибку настолько, насколько он был включён.', () => 'An FFN neuron is responsible for the error as much as it was on.', () => 'FFN neyroni xato uchun qanchalik yoqilgan bo‘lsa, shunchalik javobgar.'],
    gradF: [() => 'Вклады всех позиций собраны в одни веса.', () => 'The contributions of all positions are collected in the same weights.', () => 'Barcha pozitsiyalar hissalari bitta vaznlarga yig‘ildi.'],
    backNormA: [() => 'Ошибка прошла назад через нормализацию.', () => 'The error passed back through the normalization.', () => 'Xato normallash orqali orqaga o‘tdi.'],
    backResA: [() => 'Ошибка дошла до выхода внимания.', () => 'The error reached the attention output.', () => 'Xato diqqat chiqishiga yetdi.'],
    gradO: [() => 'Матрица смешивания узнала, какие числа внимания усилить, а какие ослабить.', () => 'The mixing matrix learned which numbers of attention to strengthen and which to weaken.', () => 'Aralashtirish matritsasi diqqatning qaysi sonlarini kuchaytirish, qaysilarini susaytirishni bildi.'],
    backMix: [() => 'Теперь каждая голова знает свою часть ошибки.', () => 'Now every head knows its part of the error.', () => 'Endi har bir bosh xatoning o‘z qismini biladi.'],
    backSoft: [() => 'Сумма градиентов каждой строки оценок равна нулю: внимание можно только перераспределить.', () => 'The gradients of every row of scores add up to zero: attention can only be redistributed.', () => 'Baholarning har bir satri gradiyentlari yig‘indisi nol: diqqatni faqat qayta taqsimlash mumkin.'],
    backQkv: [() => 'Запросы и ключи узнали, как смотреть, а значения — что отдавать.', () => 'The queries and keys learned how to look, the values — what to give.', () => 'So‘rovlar va kalitlar qanday qarashni, qiymatlar esa nima berishni bildi.'],
    gradP: [() => 'Матрицы внимания собрали вклады всех позиций.', () => 'The attention matrices collected the contributions of all positions.', () => 'Diqqat matritsalari barcha pozitsiyalar hissalarini yig‘di.'],
    updU: [() => 'Выходной слой сдвинут против градиентов.', () => 'The output layer moved against its gradients.', () => 'Chiqish qatlami gradiyentlarga qarshi siljidi.'],
    updF: [() => 'FFN обновлён.', () => 'The FFN is updated.', () => 'FFN yangilandi.'],
    updO: [() => 'Матрица смешивания обновлена.', () => 'The mixing matrix is updated.', () => 'Aralashtirish matritsasi yangilandi.'],
    updP: [() => 'Матрицы внимания обновлены: в следующий раз сеть посмотрит чуть иначе.', () => 'The attention matrices are updated: next time the network will look a little differently.', () => 'Diqqat matritsalari yangilandi: keyingi safar tarmoq biroz boshqacha qaraydi.'],
  });
  function explain(p, st, lang, K) {
    const X = EXPL[L3(lang)];
    const type = st.type.replace('tf.', '');
    const d = dims(p.transformer);
    const v = (x, q = 4) => K.ntex(x, lang, q);
    if (!X[type]) return '';
    const M = runOf(p, st.t)[st.t];
    const hd = /^[as](\d)/.exec(st.key);
    const A0 = hd ? HN[+hd[1] - 1] : 'A';
    if (type === 'score') {
      const ids = d.rows.flatMap((i) => d.sees(i).map((j) => 's' + A0 + '.' + i + '.' + j));
      const top = ids.reduce((a, b) => (M.g[b] > M.g[a] ? b : a));
      return X.score('$' + M.BY[top].tex + ' = ' + v(M.g[top]) + '$');
    }
    if (type === 'attn') {
      return d.rows.map((i) => {
        const js = d.sees(i);
        const a = js.map((j) => M.g['a' + A0 + '.' + i + '.' + j]);
        const k = a.indexOf(Math.max(...a));
        return X.attn(i, js[k], '$' + v(a[k]) + '$');
      }).join(' ');
    }
    if (type === 'out') return X.out(M.outs.map((q) => '$' + M.BY[q].tex + ' = ' + v(M.g[q]) + '$').join(', '));
    if (type === 'loss') return X.loss(M.BY.L.tex + ' = ' + v(M.g.L, 5), st.t ? M.g.L - runOf(p, st.t - 1)[st.t - 1].g.L : null);
    return X[type]();
  }
  const HOW = {
    ru: { title: 'Как решать', link: 'Обратный проход — в уроке', pos: R`Прибавьте позиции: $X = E + P$. `, a: R`Каждую строку умножьте на $W^{Q}$, $W^{K}$, $W^{V}$; оценки $s_{ij} = \frac{q_i\cdot k_j}{\sqrt{d_k}}$, softmax по строке, выход $h_i = \sum_j\alpha_{ij}v_j$.`,
      then: 'Затем ', sub: ['остаточная связь', 'нормализация', 'FFN'], each: ' — для каждой позиции отдельно.', out: R`Строку читает выходной слой $W^{U}$, $\mathbf b^{U}$.`,
      b: R`Ответ, потери и ошибка выхода $\delta^{\circ} = \hat y - y$.`, c: R`Назад по тем же слоям: у каждой строки сложите вклады всех, кто её читал; через softmax внимания — $\alpha_{ij}(g_{ij} - \overline g_i)$.`,
      d: R`Градиент каждой матрицы — сумма по позициям; новый параметр $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`, sum: ' Потери позиций складываются.' },
    en: { title: 'How to solve', link: 'The backward pass — in lesson', pos: R`Add the positions: $X = E + P$. `, a: R`Multiply every row by $W^{Q}$, $W^{K}$, $W^{V}$; the scores $s_{ij} = \frac{q_i\cdot k_j}{\sqrt{d_k}}$, softmax over the row, the output $h_i = \sum_j\alpha_{ij}v_j$.`,
      then: 'Then ', sub: ['the residual connection', 'the normalization', 'the FFN'], each: ' — for every position separately.', out: R`The output layer $W^{U}$, $\mathbf b^{U}$ reads the row.`,
      b: R`The answer, the loss and the output error $\delta^{\circ} = \hat y - y$.`, c: R`Back through the same layers: for every row add the contributions of everyone who read it; through the softmax of attention — $\alpha_{ij}(g_{ij} - \overline g_i)$.`,
      d: R`The gradient of every matrix is a sum over positions; the new parameter is $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`, sum: ' The losses of the positions add up.' },
    uz: { title: 'Qanday yechish', link: 'Teskari o‘tish — darsda', pos: R`Pozitsiyalarni qo‘shing: $X = E + P$. `, a: R`Har bir satrni $W^{Q}$, $W^{K}$, $W^{V}$ ga ko‘paytiring; baholar $s_{ij} = \frac{q_i\cdot k_j}{\sqrt{d_k}}$, satr bo‘yicha softmax, chiqish $h_i = \sum_j\alpha_{ij}v_j$.`,
      then: 'Keyin ', sub: ['qoldiq bog‘lanish', 'normallash', 'FFN'], each: ' — har pozitsiya uchun alohida.', out: R`Satrni $W^{U}$, $\mathbf b^{U}$ chiqish qatlami o‘qiydi.`,
      b: R`Javob, yo‘qotish va chiqish xatosi $\delta^{\circ} = \hat y - y$.`, c: R`O‘sha qatlamlar bo‘ylab orqaga: har bir satrda uni o‘qiganlarning hissalarini qo‘shing; diqqat softmaxi orqali — $\alpha_{ij}(g_{ij} - \overline g_i)$.`,
      d: R`Har bir matritsa gradiyenti — pozitsiyalar bo‘yicha yig‘indi; yangi parametr $\theta + \bigl(-\eta\,\frac{\partial L}{\partial\theta}\bigr)$.`, sum: ' Pozitsiyalar yo‘qotishlari qo‘shiladi.' },
  };
  function howto(p, lang) {
    const H = HOW[L3(lang)];
    const s = p.transformer;
    const sub = H.sub.filter((_, k) => [s.res, s.norm !== 'none', s.ffn][k]);
    const items = [(s.pos ? H.pos : '') + H.a, sub.length ? H.then + sub.join(', ') + H.each : H.out, H.b + (dims(s).all ? H.sum : ''), H.c, H.d];
    return { title: H.title, items: items.map(tight), lesson: '8.3', anchor: 'equations', link: H.link + ' 8.3' };
  }
  const SUMT = tr3({ a: ['внимание последней позиции', 'attention of the last position', 'oxirgi pozitsiya diqqati'], l: ['потери', 'loss', 'yo‘qotish'] });
  function summary(p, lang, K) {
    const ok = (p.st && p.st.ok) || {};
    const s = p.transformer;
    const d = dims(s);
    const rows = [];
    const sep = lang === 'en' ? ',\\ ' : ';\\ ';
    const show = (v) => (v.length > 1 ? '(' + v.map((x) => K.ntex(x, lang, 4)).join(sep) + ')' : K.ntex(v[0], lang, 4));
    const i = d.rows[d.rows.length - 1];
    for (let n = 0; n <= s.steps + more.max(); n++) {
      if (!(ok['loss_' + n] === 1 || ok['loss_' + n] === 2)) continue;
      const M = runOf(p, n)[n];
      rows.push(['$' + n + '$', '$' + d.heads.map((A0) => show(d.sees(i).map((j) => M.g['a' + A0 + '.' + i + '.' + j]))).join(sep) + '$', '$' + d.outs.map((t) => show(J(d.nO).map((k) => M.g['yh.' + t + '.' + k]))).join(sep) + '$', '$' + K.ntex(M.g.L, lang, 5) + '$']);
    }
    const X = SUMT[L3(lang)];
    return { head: ['$n$', X.a, d.nO > 1 ? R`$\hat{\mathbf y}^{(n)}$` : R`$\hat y^{(n)}$`, X.l + ' $L^{(n)}$'], rows };
  }

  /* =================================================================================
   * Проверка условия и схема ответа ИИ
   * ================================================================================= */
  const VV = tr3({
    kink: ['входы ReLU не должны попадать в излом: z = 0', 'ReLU inputs must not hit the kink: z = 0', 'ReLU kirishlari sinish nuqtasiga tushmasligi kerak: z = 0'],
    blow: ['числа слишком велики или не определены', 'the numbers are too large or undefined', 'sonlar juda katta yoki aniqlanmagan'],
    flat: ['в строке перед нормализацией все числа одинаковы (или нули): разброс равен нулю', 'all numbers of a row before the normalization are equal (or zeros): the spread is zero', 'normallashdan oldingi satrda barcha sonlar bir xil (yoki nol): tarqoqlik nolga teng'],
  });
  function validate(r, p, errors, lang) {
    const sp = readSpec(r.transformer);
    if (!sp) {
      errors.push(VERR[L3(lang)].transformer);
      return;
    }
    numErrors(sp, sp.steps + 1).forEach((e) => errors.push(VV[L3(lang)][e]));
    if (!errors.length) p.transformer = sp;
  }
  /** Ответы модели для сверки: потери до шага и градиент сдвигов выхода. */
  const answers = (D) => [['out', D.it[0].g.L], ['grad', D.it[0].nodes.filter((x) => x.key === 'bU').map((x) => D.it[0].bar[x.id])]];
  const more = { max: () => 3, steps: (p) => p.transformer.steps, can: (p, U) => numErrors(p.transformer, U).length === 0 };
  const moreNote = (p, lang) => TL(lang).moreNote(p.transformer.steps);
  const calcInfo = () => null;
  const schema = (K) => {
    const M = K.arr(K.arr(K.nm));
    const en = (e) => ({ type: 'string', enum: e });
    return K.obj({
      x: M, pos: M, mem: M, mask: en(MASKS), heads: K.arr(K.obj({ Q: M, K: M, V: M })), O: M, res: { type: 'boolean' }, norm: en(NORMS), place: en(PLACES),
      ffn: K.obj({ W1: M, b1: K.arr(K.nm), W2: M, b2: K.arr(K.nm), act: en(ACTS) }), U: M, bU: K.arr(K.nm), out: en(OUTS), loss: en(LOSSES), read: en(READS), y: M, eta: K.nm, steps: { type: 'integer' },
      labels: K.obj({ x: K.arr(K.str), y: K.arr(K.str), m: K.arr(K.str) }),
    });
  };
  Object.assign(A, { tr3, tight, L3, ACT_NAME, OUT_NAME, LOSS_NAME, T, tables, statement, netFormula, explain, howto, summary, validate, answers, more, moreNote, calcInfo, schema, matT, rowT });
})(typeof window !== 'undefined' ? window : globalThis);
