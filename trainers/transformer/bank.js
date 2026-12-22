/* =====================================================================================
 * Встроенный набор тренажёра «Трансформер» (MC.transformerBank): задачи, которые работают без ИИ-сервера.
 * Каждую задачу проверяет validate ядра (tests/js/transformertrainer.test.js): размеры в пределах LIM, нет излома ReLU
 * и нулевого разброса, числа конечны, потери после каждого шага обучения меньше, чем до него. Тексты — на трёх языках.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const R = String.raw;
  const tf = (x, heads, U, bU, y, o) => Object.assign({ x, pos: null, mem: null, mask: 'none', heads, O: null, res: false, norm: 'none', place: 'post', ffn: null, U, bU, out: 'id', loss: 'mse', read: 'last', y, eta: 0.1, steps: 1 }, o);
  const hd = (Q, K, V) => ({ Q, K, V });
  MC.transformerBank = [
    // ------------------------------------------------------------------ уровень 1
    {
      key: 'tf-first', kind: 'transformer', level: 1,
      title: t3('Первое внимание: два токена', 'The first attention: two tokens', 'Birinchi diqqat: ikki token'),
      story: t3('Второй токен спрашивает, на кого ему смотреть: на первый или на себя. Запрос, ключ и значение — по одному числу.', 'The second token asks whom to look at: the first token or itself. The query, the key and the value are one number each.', 'Ikkinchi token kimga qarashni so‘raydi: birinchisigami yoki o‘zigami. So‘rov, kalit va qiymat — bittadan son.'),
      idea: t3(R`Выход внимания — взвешенное среднее двух значений; веса даёт softmax от произведений запроса на ключи.`, R`The attention output is a weighted mean of two values; softmax of the products of the query with the keys gives the weights.`, R`Diqqat chiqishi — ikki qiymatning vaznli o‘rtachasi; vaznlarni so‘rovning kalitlarga ko‘paytmalaridan olingan softmax beradi.`),
      transformer: tf([[1, 0], [0, 1]], [hd([[0.5], [1]], [[1], [-0.5]], [[2], [1]])], [[1]], [0], [[1]], { eta: 0.2 }),
    },
    {
      key: 'tf-zero-query', kind: 'transformer', level: 1,
      title: t3('Нулевой запрос: внимание поровну', 'A zero query: attention shared equally', 'Nol so‘rov: diqqat teng bo‘linadi'),
      story: t3(R`Матрица $W^{Q}$ пока нулевая, поэтому все оценки равны нулю.`, R`The matrix $W^{Q}$ is still zero, so all scores are zero.`, R`$W^{Q}$ matritsa hozircha nol, shuning uchun barcha baholar nolga teng.`),
      idea: t3(R`При равных оценках внимание — обычное среднее, но градиент по $W^{Q}$ уже не нулевой: сеть учится смотреть.`, R`With equal scores attention is the plain mean, but the gradient of $W^{Q}$ is already non-zero: the network learns to look.`, R`Teng baholarda diqqat — oddiy o‘rtacha, lekin $W^{Q}$ gradiyenti allaqachon noldan farqli: tarmoq qarashni o‘rganadi.`),
      transformer: tf([[1, 0], [0, 1], [1, 1]], [hd([[0], [0]], [[1], [0.5]], [[1], [-1]])], [[1]], [0], [[1]], { eta: 0.5 }),
    },
    {
      key: 'tf-scale', kind: 'transformer', level: 1,
      title: t3(R`Запрос из двух чисел: зачем $\sqrt{d_k}$`, R`A query of two numbers: why $\sqrt{d_k}$`, R`Ikki sonli so‘rov: $\sqrt{d_k}$ nega kerak`),
      story: t3(R`Здесь $d_k = 2$: оценка — скалярное произведение двух чисел запроса и ключа, делённое на $\sqrt 2$.`, R`Here $d_k = 2$: a score is the dot product of the two numbers of the query and the key, divided by $\sqrt 2$.`, R`Bu yerda $d_k = 2$: baho — so‘rov va kalitning ikki soni skalyar ko‘paytmasi, $\sqrt 2$ ga bo‘linadi.`),
      idea: t3(R`Делитель $\sqrt{d_k}$ сохраняет разброс оценок, и в обратном проходе он снова появляется у запроса и ключа.`, R`The divisor $\sqrt{d_k}$ keeps the spread of the scores, and in the backward pass it appears again for the query and the key.`, R`$\sqrt{d_k}$ bo‘luvchi baholar tarqoqligini saqlaydi va teskari o‘tishda so‘rov va kalitda yana paydo bo‘ladi.`),
      transformer: tf([[1, 0], [0, 1]], [hd([[1, 0], [0.5, 1]], [[1, -1], [0, 1]], [[1, 0.5], [-1, 1]])], [[1], [-0.5]], [0], [[1]], { eta: 0.2 }),
    },
    {
      key: 'tf-recall', kind: 'transformer', level: 1,
      title: t3('Вспомнить нужный токен', 'Recall the right token', 'Kerakli tokenni eslash'),
      story: t3('Три токена: у каждого метка (первое число) и содержимое (второе). Последний ищет токен с такой же меткой. Только прямой и обратный проход.', 'Three tokens: each has a tag (the first number) and a content (the second). The last one looks for a token with the same tag. Only a forward and a backward pass.', 'Uch token: har birida belgi (birinchi son) va mazmun (ikkinchisi). Oxirgisi xuddi shunday belgili tokenni qidiradi. Faqat to‘g‘ri va teskari o‘tish.'),
      idea: t3('Запрос и ключ сравнивают метки, значение отдаёт содержимое — так внимание работает как поиск по памяти.', 'The query and the key compare the tags, the value gives the content — this is how attention works as a memory lookup.', 'So‘rov va kalit belgilarni solishtiradi, qiymat mazmunni beradi — diqqat xotiradan qidirish kabi shunday ishlaydi.'),
      transformer: tf([[1, 0.8], [-1, 0.2], [1, 0]], [hd([[1.5], [0]], [[1], [0]], [[0], [1]])], [[1.5]], [0], [[1]], { steps: 0 }),
    },
    {
      key: 'tf-tone', kind: 'transformer', level: 1,
      title: t3('Тон отзыва: сигмоида после внимания', 'Review tone: a sigmoid after attention', 'Sharh ohangi: diqqatdan keyin sigmoida'),
      story: t3('Слова «совсем», «не», «плохо» заданы двумя числами: отрицание и оценка. Сеть даёт вероятность, что отзыв хороший.', 'The words “not”, “at all”, “bad” are given by two numbers: negation and rating. The network gives the probability that the review is good.', '«Umuman», «yomon», «emas» so‘zlari ikki son bilan berilgan: inkor va baho. Tarmoq sharh yaxshi ekanligi ehtimolini beradi.'),
      idea: t3(R`Сигмоида с бинарной перекрёстной энтропией даёт на выходе $\delta^{\circ} = \hat y - y$ — дальше обычный обратный проход через внимание.`, R`A sigmoid with binary cross-entropy gives $\delta^{\circ} = \hat y - y$ at the output — then comes the ordinary backward pass through attention.`, R`Binar kross-entropiyali sigmoida chiqishda $\delta^{\circ} = \hat y - y$ beradi — keyin diqqat orqali oddiy teskari o‘tish.`),
      transformer: tf([[0, 0.5], [1, 0], [0, -1]], [hd([[0], [-1]], [[1], [0.2]], [[1.5], [0.5]])], [[1]], [-0.2], [[1]], { out: 'sig', loss: 'bce', eta: 0.5 }),
    },
    // ------------------------------------------------------------------ уровень 2
    {
      key: 'tf-causal', kind: 'transformer', level: 2,
      title: t3('Причинная маска: ответ на каждой позиции', 'A causal mask: an answer at every position', 'Sababiy niqob: har pozitsiyada javob'),
      story: t3('Сеть предсказывает следующий элемент ряда на каждой позиции и не должна подглядывать вперёд.', 'The network predicts the next element of the series at every position and must not peek ahead.', 'Tarmoq har pozitsiyada qatorning keyingi elementini bashorat qiladi va oldinga qaramasligi kerak.'),
      idea: t3(R`Первая позиция видит только себя: её вес внимания равен 1, а градиент оценки — нулю.`, R`The first position sees only itself: its attention weight is 1, and the gradient of its score is zero.`, R`Birinchi pozitsiya faqat o‘zini ko‘radi: uning diqqat vazni 1, bahosi gradiyenti esa nol.`),
      transformer: tf([[1, 0], [0.5, 1], [0, 1]], [hd([[1], [0.5]], [[0.5], [1]], [[1], [-0.5]])], [[1]], [0], [[0.5], [0], [-0.5]], { mask: 'causal', read: 'all', eta: 0.2 }),
    },
    {
      key: 'tf-position', kind: 'transformer', level: 2,
      title: t3('Одинаковые слова на разных местах', 'The same words at different places', 'Turli o‘rindagi bir xil so‘zlar'),
      story: t3('Первый и третий токены одинаковы. Без позиций внимание не отличило бы их; здесь к эмбеддингам прибавлен вектор места.', 'The first and the third tokens are the same. Without positions attention could not tell them apart; here the vector of the place is added to the embeddings.', 'Birinchi va uchinchi tokenlar bir xil. Pozitsiyalarsiz diqqat ularni farqlay olmas edi; bu yerda embeddinglarga o‘rin vektori qo‘shilgan.'),
      idea: t3('Позиционное кодирование делает ключи одинаковых слов разными — и веса внимания тоже.', 'Positional encoding makes the keys of equal words different — and the attention weights too.', 'Pozitsion kodlash bir xil so‘zlar kalitlarini har xil qiladi — diqqat vaznlarini ham.'),
      transformer: tf([[1, 0], [0, 1], [1, 0]], [hd([[0.5], [1]], [[1], [-1]], [[1], [0.5]])], [[1]], [0.1], [[0.2]], { pos: [[0, 0.5], [0.5, 0], [0, -0.5]], eta: 0.2 }),
    },
    {
      key: 'tf-heads', kind: 'transformer', level: 2,
      title: t3('Две головы смотрят на разное', 'Two heads look at different things', 'Ikki bosh turli narsaga qaraydi'),
      story: t3(R`Голова A ищет похожий токен, голова B — непохожий; матрица $W^{O}$ смешивает их находки.`, R`Head A looks for a similar token, head B — for a different one; the matrix $W^{O}$ mixes their findings.`, R`A bosh o‘xshash tokenni, B bosh — o‘xshamaganini qidiradi; $W^{O}$ matritsa topganlarini aralashtiradi.`),
      idea: t3(R`У каждой головы свои $W^{Q}$, $W^{K}$, $W^{V}$ и свои веса внимания, а ошибка делится между ними строками $W^{O}$.`, R`Each head has its own $W^{Q}$, $W^{K}$, $W^{V}$ and its own attention weights, and the error is split between them by the rows of $W^{O}$.`, R`Har bir boshning o‘z $W^{Q}$, $W^{K}$, $W^{V}$ va diqqat vaznlari bor, xato esa ular orasida $W^{O}$ satrlari bilan bo‘linadi.`),
      transformer: tf([[1, 0], [0, 1]], [hd([[1], [1]], [[0], [1]], [[1], [0.5]]), hd([[-1], [-1]], [[0.5], [1]], [[0.5], [-1]])], [[1], [0.5]], [0], [[1]], { O: [[1, 0.5], [-0.5, 1]], eta: 0.1 }),
    },
    {
      key: 'tf-residual', kind: 'transformer', level: 2,
      title: t3('Остаточная связь: вход плюс поправка', 'A residual connection: input plus correction', 'Qoldiq bog‘lanish: kirish plyus tuzatma'),
      story: t3('Внимание добавляет поправку к токену, а не заменяет его; ответ — вероятность.', 'Attention adds a correction to the token instead of replacing it; the answer is a probability.', 'Diqqat tokenni almashtirmaydi, unga tuzatma qo‘shadi; javob — ehtimol.'),
      idea: t3('Градиент проходит через сумму без множителей — поэтому глубокие трансформеры удаётся обучать.', 'The gradient passes through the sum without any factors — this is why deep transformers can be trained.', 'Gradiyent yig‘indidan ko‘paytuvchilarsiz o‘tadi — chuqur transformerlarni shuning uchun o‘qitish mumkin.'),
      transformer: tf([[0.5, 1], [1, -0.5]], [hd([[1, 0], [0, 1]], [[1, 0.5], [0, 1]], [[0.5, 0], [0.5, -0.5]])], [[1], [-1]], [-0.5], [[0]], { res: true, out: 'sig', loss: 'bce', eta: 0.3 }),
    },
    {
      key: 'tf-cross', kind: 'transformer', level: 2,
      title: t3('Перекрёстное внимание: декодер смотрит в кодировщик', 'Cross-attention: the decoder looks into the encoder', 'Kesishgan diqqat: dekoder kodlovchiga qaraydi'),
      story: t3(R`При переводе декодер спрашивает память: строки $C$ — три слова исходного предложения. Запрос — от последнего слова перевода.`, R`In translation the decoder asks the memory: the rows of $C$ are three words of the source sentence. The query comes from the last word of the translation.`, R`Tarjimada dekoder xotiradan so‘raydi: $C$ satrlari — asl gapning uch so‘zi. So‘rov — tarjimaning oxirgi so‘zidan.`),
      idea: t3('Запрос приходит из одной последовательности, ключи и значения — из другой; формулы внимания те же.', 'The query comes from one sequence, the keys and values — from another; the attention formulas are the same.', 'So‘rov bir ketma-ketlikdan, kalitlar va qiymatlar boshqasidan keladi; diqqat formulalari o‘sha-o‘sha.'),
      transformer: tf([[1, 0], [0.5, 1]], [hd([[1], [0.5]], [[1], [0.5]], [[-1], [1]])], [[2]], [0], [[1]], { mem: [[1, 0], [0, 1], [-1, 1]], eta: 0.1 }),
    },
    {
      key: 'tf-mean', kind: 'transformer', level: 2,
      title: t3('Ответ со среднего по позициям', 'The answer from the mean over positions', 'Javob pozitsiyalar o‘rtachasidan'),
      story: t3('Так классифицируют целое предложение: каждая позиция посмотрела на все, затем их строки усреднили.', 'This is how a whole sentence is classified: every position looked at all of them, then their rows were averaged.', 'Butun gap shunday tasniflanadi: har pozitsiya hammasiga qaradi, keyin ularning satrlari o‘rtachalandi.'),
      idea: t3('Каждой позиции достаётся равная доля ошибки; градиенты общих матриц складываются по позициям.', 'Every position gets an equal share of the error; the gradients of the shared matrices add up over positions.', 'Har pozitsiyaga xatoning teng ulushi tegadi; umumiy matritsalar gradiyentlari pozitsiyalar bo‘yicha qo‘shiladi.'),
      transformer: tf([[1, 0.5], [-0.5, 1]], [hd([[1], [0]], [[0.5], [1]], [[1], [1]])], [[1.5]], [-0.5], [[1]], { read: 'mean', out: 'sig', loss: 'bce', eta: 0.5 }),
    },
    // ------------------------------------------------------------------ уровень 3
    {
      key: 'tf-next-token', kind: 'transformer', level: 3,
      title: t3('Угадать следующую букву', 'Guess the next letter', 'Keyingi harfni topish'),
      story: t3('Слово «aba»: вход — one-hot коды букв a и b, цель каждой позиции — следующая буква. Так устроена языковая модель в самом малом размере.', 'The word “aba”: the input is the one-hot codes of the letters a and b, the target of every position is the next letter. This is a language model at its smallest.', '«aba» so‘zi: kirish — a va b harflarining one-hot kodlari, har pozitsiyaning nishoni — keyingi harf. Til modeli eng kichik o‘lchamda shunday tuzilgan.'),
      idea: t3(R`Два разных softmax: во внимании — по позициям, на выходе — по словарю; потери позиций складываются.`, R`Two different softmaxes: in attention — over positions, at the output — over the vocabulary; the losses of the positions add up.`, R`Ikki xil softmax: diqqatda — pozitsiyalar bo‘yicha, chiqishda — lug‘at bo‘yicha; pozitsiyalar yo‘qotishlari qo‘shiladi.`),
      transformer: tf([[1, 0], [0, 1]], [hd([[1, 0], [0, 1]], [[1, 0.5], [-0.5, 1]], [[1, 0], [0, 1]])], [[-0.5, 1], [1, -0.5]], [0, 0], [[0, 1], [1, 0]], { mask: 'causal', read: 'all', out: 'softmax', loss: 'ce', eta: 0.5, labels: { x: ['a', 'b'], y: ['a', 'b'], m: [] } }),
    },
    {
      key: 'tf-post-ln', kind: 'transformer', level: 3,
      title: t3('Блок 2017 года: LayerNorm после суммы и ReLU', 'The 2017 block: LayerNorm after the sum and ReLU', '2017-yil bloki: yig‘indidan keyin LayerNorm va ReLU'),
      story: t3('Устройство из статьи «Attention Is All You Need»: внимание, сумма, нормализация, FFN с ReLU, снова сумма и нормализация.', 'The structure from “Attention Is All You Need”: attention, the sum, the normalization, an FFN with ReLU, the sum and the normalization again.', '«Attention Is All You Need» maqolasidagi tuzilish: diqqat, yig‘indi, normallash, ReLU li FFN, yana yig‘indi va normallash.'),
      idea: t3(R`Через LayerNorm ошибка идёт тремя путями: через само число, через $\mu$ и через $\sigma$.`, R`Through LayerNorm the error goes along three paths: through the number itself, through $\mu$ and through $\sigma$.`, R`LayerNorm orqali xato uch yo‘l bilan ketadi: sonning o‘zi, $\mu$ va $\sigma$ orqali.`),
      transformer: tf([[1, 0, 0.5], [0, 1, -0.5]], [hd([[1], [0.5], [0]], [[0.5], [1], [0]], [[1], [0], [1]])], [[1], [-0.5], [0.5]], [0], [[1]], { O: [[1, -0.5, 0.5]], res: true, norm: 'ln', ffn: { W1: [[1, -0.5], [0.5, 1], [-1, 0.5]], b1: [0.1, 0.2], W2: [[0.5, 0, 1], [-0.5, 1, 0]], b2: [0, 0, 0], act: 'relu' }, eta: 0.05 }),
    },
    {
      key: 'tf-pre-rms', kind: 'transformer', level: 3,
      title: t3('Как в LLaMA: RMSNorm перед подслоем и SiLU', 'As in LLaMA: RMSNorm before the sublayer and SiLU', 'LLaMA dagidek: qatlamcha oldidan RMSNorm va SiLU'),
      story: t3('Современный порядок: нормализация стоит перед вниманием и перед FFN, а остаточная дорога остаётся чистой. Упрощение: у настоящей LLaMA в FFN есть ещё умножение на вентиль.', 'The modern order: the normalization stands before attention and before the FFN, and the residual road stays clean. A simplification: the FFN of the real LLaMA also has a multiplicative gate.', 'Zamonaviy tartib: normallash diqqat va FFN oldida turadi, qoldiq yo‘l esa toza qoladi. Soddalashtirish: haqiqiy LLaMA FFN ida ventilga ko‘paytirish ham bor.'),
      idea: t3('Вклад остаточной связи доходит до выхода внимания без множителей, а вклад FFN — через веса и нормализацию.', 'The contribution of the residual connection reaches the attention output without factors, that of the FFN — through the weights and the normalization.', 'Qoldiq bog‘lanish hissasi diqqat chiqishiga ko‘paytuvchilarsiz, FFN hissasi — vaznlar va normallash orqali yetadi.'),
      transformer: tf([[1, 2], [2, -1]], [hd([[1, 0], [0, 0.5]], [[0.5, 0], [1, 1]], [[1, 0], [0.5, 0.5]])], [[0.5], [1]], [0], [[1]], { res: true, norm: 'rms', place: 'pre', ffn: { W1: [[1, 0.5], [-0.5, 1]], b1: [0, 0.1], W2: [[0.5, -0.5], [1, 0.5]], b2: [0, 0], act: 'silu' }, eta: 0.05 }),
    },
    {
      key: 'tf-two-steps', kind: 'transformer', level: 3,
      title: t3('Два шага обучения: внимание меняется', 'Two training steps: attention changes', 'Ikki o‘qitish qadami: diqqat o‘zgaradi'),
      story: t3('Одни и те же токены, две итерации. Следите, как веса внимания переходят к токену, который помогает ответу.', 'The same tokens, two iterations. Watch the attention weights move to the token that helps the answer.', 'O‘sha tokenlar, ikki iteratsiya. Diqqat vaznlari javobga yordam beradigan tokenga qanday o‘tishini kuzating.'),
      idea: t3(R`Градиенты второго шага считаются с новыми весами $\theta^{(1)}$ — старые $Q$, $K$, $V$ уже не годятся.`, R`The gradients of the second step are computed with the new weights $\theta^{(1)}$ — the old $Q$, $K$, $V$ no longer fit.`, R`Ikkinchi qadam gradiyentlari yangi $\theta^{(1)}$ vaznlar bilan hisoblanadi — eski $Q$, $K$, $V$ endi yaramaydi.`),
      transformer: tf([[1, 0], [0, 1]], [hd([[0], [0.5]], [[0.5], [-0.5]], [[1], [-1]])], [[1]], [0], [[1]], { eta: 0.5, steps: 2 }),
    },
    {
      key: 'tf-gpt-block', kind: 'transformer', level: 3,
      title: t3('Блок целиком, как в GPT-1', 'A whole block, as in GPT-1', 'Butun blok, GPT-1 dagidek'),
      story: t3('Три токена с позициями, две головы, причинная маска, нормализация после суммы, FFN с GELU и softmax по двум вариантам следующего токена.', 'Three tokens with positions, two heads, a causal mask, normalization after the sum, an FFN with GELU and softmax over two options of the next token.', 'Pozitsiyali uch token, ikki bosh, sababiy niqob, yig‘indidan keyin normallash, GELU li FFN va keyingi tokenning ikki varianti bo‘yicha softmax.'),
      idea: t3('Всё вместе — настоящий шаг обучения языковой модели, только числа маленькие.', 'Everything together — a real training step of a language model, only the numbers are small.', 'Hammasi birga — til modelining haqiqiy o‘qitish qadami, faqat sonlar kichik.'),
      transformer: tf([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [hd([[1], [0], [0.5]], [[0.5], [1], [0]], [[1], [0], [-1]]), hd([[0], [1], [-0.5]], [[1], [-1], [0.5]], [[0.5], [1], [0]])], [[1, -1], [-0.5, 0.5], [0, 1]], [0, 0], [[1, 0]], {
        pos: [[0, 0.1, 0.2], [0.2, 0, 0.1], [0.1, 0.2, 0]], mask: 'causal', O: [[1, 0, 0.5], [0, 1, -0.5]], res: true, norm: 'ln',
        ffn: { W1: [[1, 0], [0, 1], [0.5, -0.5]], b1: [0, 0.1], W2: [[0.5, 0, -0.5], [0, 0.5, 1]], b2: [0, 0, 0], act: 'gelu' }, out: 'softmax', loss: 'ce', eta: 0.2, labels: { x: [], y: ['a', 'b'], m: [] },
      }),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
