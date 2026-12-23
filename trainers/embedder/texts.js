/* =====================================================================================
 * Тренажёр «Embedder»: условие задачи, памятка, смысл шага из чисел задачи, таблица итога и названия — на трёх языках.
 * Подключается после steptext.js, до embtr.js. Строка таблицы — тройка [ru, en, uz]; TeX — только в String.raw.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.emb;
  const T0 = MC.embTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const { J, trainable, LIM } = E;
  const { S, split } = T0;
  const ix = (lang) => Math.max(0, LG.indexOf(lang));
  const m$ = (s) => '$' + s + '$';

  /* ------------------------------------ названия ------------------------------------ */
  const KIND = split({
    cooc: ['Соседства и PPMI', 'Co-occurrence and PPMI', 'Qo‘shnichilik va PPMI'],
    lookup: ['Слой эмбеддингов', 'Embedding layer', 'Embedding qatlami'],
    sgns: ['word2vec: skip-gram', 'word2vec: skip-gram', 'word2vec: skip-gram'],
    cbow: ['word2vec: CBOW', 'word2vec: CBOW', 'word2vec: CBOW'],
    glove: ['GloVe', 'GloVe', 'GloVe'],
    pos: ['Позиции: синусоиды и RoPE', 'Positions: sinusoids and RoPE', 'Pozitsiyalar: sinusoidalar va RoPE'],
    sent: ['Вектор текста и поиск', 'Text vector and search', 'Matn vektori va qidiruv'],
    contrast: ['Контрастное обучение', 'Contrastive learning', 'Kontrast o‘qitish'],
  });
  const KDESC = split({
    cooc: ['Кто с кем стоит рядом → PMI → строка PPMI как вектор слова → косинус. Эмбеддинг без нейросети.', 'Who stands next to whom → PMI → a PPMI row as the word vector → cosine. An embedding without a neural network.', 'Kim kim bilan yonma-yon → PMI → PPMI satri so‘z vektori sifatida → kosinus. Neyron tarmoqsiz embedding.'],
    lookup: [R`Строки таблицы $E$ по номерам токенов, среднее, классификатор и градиент, который меняет только свои строки.`, R`Rows of the table $E$ by token ids, the mean, a classifier and a gradient that changes only its own rows.`, R`Token raqamlari bo‘yicha $E$ satrlari, o‘rtacha, klassifikator va faqat o‘z satrlarini o‘zgartiradigan gradiyent.`],
    sgns: ['Слово предсказывает соседа, а несколько случайных слов служат отрицательными примерами.', 'A word predicts its neighbour, and a few random words serve as negative samples.', 'So‘z qo‘shnisini bashorat qiladi, bir nechta tasodifiy so‘z manfiy misol bo‘ladi.'],
    cbow: ['Среднее соседей предсказывает пропущенное слово: softmax по словарю.', 'The mean of the neighbours predicts the missing word: a softmax over the vocabulary.', 'Qo‘shnilar o‘rtachasi tushib qolgan so‘zni bashorat qiladi: lug‘at bo‘yicha softmax.'],
    glove: [R`Скалярное произведение подгоняют к $\ln X$ с весом $f(X)$ — эмбеддинги из готовой таблицы соседств.`, R`The dot product is fitted to $\ln X$ with the weight $f(X)$ — embeddings from a ready co-occurrence table.`, R`Skalyar ko‘paytma $f(X)$ vazn bilan $\ln X$ ga moslanadi — tayyor qo‘shnichilik jadvalidan embeddinglar.`],
    pos: ['Как вектор узнаёт своё место: прибавить синусоиды или повернуть. Почему важен только сдвиг.', 'How a vector learns its place: add sinusoids or rotate. Why only the shift matters.', 'Vektor o‘z o‘rnini qanday biladi: sinusoidalarni qo‘shish yoki burish. Nega faqat siljish muhim.'],
    sent: ['Пулинг токенов, косинус с запросом и ближайший текст — то, что делает поиск по смыслу.', 'Token pooling, the cosine with the query and the closest text — what semantic search does.', 'Tokenlar poolingi, so‘rov bilan kosinus va eng yaqin matn — ma’no bo‘yicha qidiruv shuni qiladi.'],
    contrast: ['InfoNCE: каждый запрос должен узнать свою пару среди всех пар пакета; температура и нормировка.', 'InfoNCE: every query must recognise its pair among all pairs of the batch; the temperature and normalisation.', 'InfoNCE: har bir so‘rov o‘z juftini paketdagi barcha juftlar ichidan tanishi kerak; harorat va normallash.'],
  });
  const AGAIN = [' — после шага ', ' — after step ', ' — qadamdan keyin: '];
  const NSTEP = [', шаг ', ', step ', ', qadam '];
  const BACK = /^(delta|gout|gmean|gemb|gctx|gcen|gin|gdelta|cdelta|ganch|gpos|gthrua|gthrub|upd)/;
  const T3 = {};
  LG.forEach((l, i) => { T3[l] = (type, n) => S[type][0][i] + (!n ? '' : BACK.test(type) ? NSTEP[i] + (n + 1) : AGAIN[i] + n); });
  const INTRO = { ru: {}, en: {}, uz: {} };
  const HINT = { ru: {}, en: {}, uz: {} };
  Object.keys(S).forEach((k) => LG.forEach((l, i) => { INTRO[l]['em.' + k] = S[k][1][i]; HINT[l]['em.' + k] = S[k][2][i]; }));

  /* ------------------------------------ условие ------------------------------------ */
  const nt = (v, l) => MC.embedderTrainer._pure.ntex(v, l, 6);
  const mat = (rows, l) => R`\begin{pmatrix}` + rows.map((r) => r.map((x) => nt(x, l)).join(' & ')).join(R` \\ `) + R`\end{pmatrix}`;
  const sep = (l) => (l === 'en' ? R`,\ ` : R`;\ `);
  const vec = (r, l) => '(' + r.map((x) => nt(x, l)).join(sep(l)) + ')';
  const steps = (n, l) => [['Выполните прямой и обратный проход.', 'Do the forward and the backward pass.', 'To‘g‘ri va teskari o‘tishni bajaring.'],
    ['Выполните один шаг обучения и посчитайте новые потери.', 'Do one training step and compute the new loss.', 'Bitta o‘qitish qadamini bajaring va yangi yo‘qotishni hisoblang.'],
    ['Выполните два шага обучения и проследите за потерями.', 'Do two training steps and follow the loss.', 'Ikkita o‘qitish qadamini bajaring va yo‘qotishni kuzating.']][n][ix(l)];
  const POOL = split({ mean: ['среднее настоящих токенов', 'the mean of the real tokens', 'haqiqiy tokenlar o‘rtachasi'], cls: ['вектор первого токена', 'the vector of the first token', 'birinchi token vektori'], max: ['максимум по каждой координате', 'the maximum of every coordinate', 'har bir koordinata maksimumi'] });
  const X = split({
    text: ['Текст', 'Text', 'Matn'], win: ['окно', 'window', 'oyna'], both: ['слов в каждую сторону', 'words each way', 'so‘z har tomonga'],
    vocab: ['Словарь по порядку появления', 'Vocabulary in order of appearance', 'Lug‘at paydo bo‘lish tartibida'],
    coocT: [(a, b) => 'Посчитайте соседства, постройте строки PPMI слов «' + a + '» и «' + b + '» и найдите косинус между ними.', (a, b) => 'Count the co-occurrences, build the PPMI rows of the words “' + a + '” and “' + b + '” and find the cosine between them.', (a, b) => 'Qo‘shniliklarni sanang, «' + a + '» va «' + b + '» so‘zlarining PPMI satrlarini tuzing va ular orasidagi kosinusni toping.'],
    lnN: ['Логарифм — натуральный.', 'The logarithm is natural.', 'Logarifm — natural.'],
    ids: ['Номера токенов', 'Token ids', 'Token raqamlari'], table: ['Таблица эмбеддингов', 'Embedding table', 'Embeddinglar jadvali'], out: ['Выходной слой', 'Output layer', 'Chiqish qatlami'],
    right: ['Верный ответ', 'Right answer', 'To‘g‘ri javob'], eta: ['Темп обучения', 'Learning rate', 'O‘qitish tezligi'], centre: ['Центральное слово', 'Centre word', 'Markaziy so‘z'],
    nb: ['настоящий сосед', 'the real neighbour', 'haqiqiy qo‘shni'], noise: ['шум', 'noise', 'shovqin'], counts: ['Частоты слов, из которых берут шум', 'Frequencies of the words the noise is drawn from', 'Shovqin olinadigan so‘zlar chastotalari'],
    ctx: ['Соседи', 'Context words', 'Qo‘shnilar'], outV: ['Выходные векторы словаря', 'Output vectors of the vocabulary', 'Lug‘atning chiqish vektorlari'], word: ['Слово', 'Word', 'So‘z'],
    two: ['У каждого слова два вектора: входной и выходной. Индекс — номер слова, затем номер координаты.', 'Every word has two vectors: the input one and the output one. The index is the word number, then the coordinate number.', 'Har bir so‘zning ikki vektori bor: kirish va chiqish. Indeks — so‘z raqami, keyin koordinata raqami.'],
    xc: ['Числа соседств', 'Co-occurrence counts', 'Qo‘shniliklar soni'], posT: ['Позиции', 'Positions', 'Pozitsiyalar'], base: ['основание', 'base', 'asos'], rad: ['Углы — в радианах, позиции считают с нуля.', 'The angles are in radians, positions start from zero.', 'Burchaklar radianda, pozitsiyalar noldan sanaladi.'],
    emb: ['Эмбеддинг слова', 'Word embedding', 'So‘z embeddingi'],
    sinT: ['Постройте векторы двух позиций, прибавьте первый к эмбеддингу и проверьте, что произведение позиций зависит только от сдвига.', 'Build the vectors of the two positions, add the first one to the embedding and check that the product of the positions depends only on the shift.', 'Ikki pozitsiya vektorlarini tuzing, birinchisini embeddingga qo‘shing va pozitsiyalar ko‘paytmasi faqat siljishga bog‘liqligini tekshiring.'],
    ropeT: ['Поверните запрос и ключ на углы их позиций и проверьте, что оценка внимания зависит только от сдвига.', 'Rotate the query and the key by the angles of their positions and check that the attention score depends only on the shift.', 'So‘rov va kalitni pozitsiyalari burchaklariga buring va diqqat bahosi faqat siljishga bog‘liqligini tekshiring.'],
    q: ['Запрос', 'Query', 'So‘rov'], k: ['ключ', 'key', 'kalit'], doc: ['текст', 'text', 'matn'], pool: ['Пулинг', 'Pooling', 'Pooling'],
    sentT: [(c) => 'Найдите векторы текстов и выберите текст, самый близкий к запросу по ' + (c ? 'косинусу.' : 'скалярному произведению.'), (c) => 'Find the text vectors and choose the text closest to the query by the ' + (c ? 'cosine.' : 'dot product.'), (c) => 'Matnlar vektorlarini toping va so‘rovga ' + (c ? 'kosinus' : 'skalyar ko‘paytma') + ' bo‘yicha eng yaqin matnni tanlang.'],
    cut: ['Используйте только первые 2 координаты: так укорачивают векторы Matryoshka.', 'Use only the first 2 coordinates: this is how Matryoshka vectors are shortened.', 'Faqat dastlabki 2 koordinatadan foydalaning: Matryoshka vektorlari shunday qisqartiriladi.'],
    pad: ['PAD — заполнитель, в пулинге не участвует.', 'PAD is a filler and takes no part in the pooling.', 'PAD — to‘ldiruvchi, poolingda qatnashmaydi.'],
    qs: ['Запросы', 'Queries', 'So‘rovlar'], ps: ['Их пары', 'Their pairs', 'Ularning juftlari'], pr: [R`Пара запроса $a_i$ — вектор $b_i$; остальные $b_j$ для него чужие.`, R`The pair of the query $a_i$ is the vector $b_i$; the other $b_j$ are strangers to it.`, R`$a_i$ so‘rovning jufti — $b_i$ vektor; qolgan $b_j$ lar unga begona.`],
    temp: ['Температура', 'Temperature', 'Harorat'], normN: ['Перед сравнением векторы приводят к длине 1.', 'Before the comparison the vectors are scaled to the length 1.', 'Solishtirishdan oldin vektorlar uzunligi 1 ga keltiriladi.'], symN: ['Потери симметричные: по строкам и по столбцам.', 'The loss is symmetric: by rows and by columns.', 'Yo‘qotish simmetrik: satrlar va ustunlar bo‘yicha.'],
  });
  const quote = (w, l) => (l === 'en' ? '“' + w + '”' : '«' + w + '»');
  const named = (ws, l) => (ws ? ' (' + ws.map((w, i) => i + 1 + ' — ' + w).join(l === 'en' ? ', ' : '; ') + ')' : '');
  function statement(p, lang) {
    const L = X[lang] || X.ru;
    const s = p[p.kind];
    const l = lang;
    const etaT = s.eta ? L.eta + ' ' + m$(R`\eta = ` + nt(s.eta, l)) + '.' : null;
    const W = s.words;
    if (p.kind === 'cooc') {
      const C = E.coocOf(s);
      return { formula: R`\cos(r_a, r_b),\quad r = \mathrm{PPMI}`, short: 'PPMI: ' + s.a + ' / ' + s.b, task: L.coocT(s.a, s.b), extra: [L.text + ': ' + quote(s.tokens.join(' '), l) + '; ' + L.win + ' ' + m$('m = ' + s.m) + ' (' + L.both + ').', L.vocab + ': ' + C.vocab.join(', ') + '.', L.lnN] };
    }
    if (p.kind === 'lookup') {
      const one = s.b.length === 1;
      const y = one ? (s.classes ? s.classes[s.y] + ' (' + m$('y = ' + s.y) + ')' : m$('y = ' + s.y)) : (s.classes ? s.classes[s.y - 1] + ' (' + s.y + ')' : String(s.y));
      return {
        formula: R`h = \tfrac1T\textstyle\sum_t E_{\mathrm{id}_t},\quad p = ` + (one ? R`\sigma(h\cdot W + b)` : R`\mathrm{softmax}(hW + b)`), short: 'Embedding ' + E.archShort(p), task: steps(s.steps, l),
        extra: [L.ids + ': ' + m$('(' + s.ids.join(sep(l)) + ')') + (W ? ' — ' + s.ids.map((r) => W[r - 1]).join(' ') : '') + '.', L.table + named(W, l) + ': ' + m$('E = ' + mat(s.E, l)) + '.', L.out + ': ' + m$('W = ' + mat(s.W, l)) + ', ' + m$('b = ' + (one ? nt(s.b[0], l) : vec(s.b, l))) + '.', L.right + ': ' + y + '. ' + etaT],
      };
    }
    if (p.kind === 'sgns') {
      return {
        formula: R`L = -\ln\sigma(v\cdot u_1) - \sum_{j \ge 2}\ln\bigl(1 - \sigma(v\cdot u_j)\bigr)`, short: 'Skip-gram: ' + (W ? W[0] + ' → ' + W[1] : E.archShort(p)), task: steps(s.steps, l),
        extra: [L.centre + (W ? ' ' + quote(W[0], l) : '') + ': ' + m$('v = ' + vec(s.v, l)) + '.', s.U.map((u, j) => m$('u_{' + (j + 1) + '} = ' + vec(u, l)) + ' — ' + (j ? L.noise : L.nb) + (W ? ' ' + quote(W[j + 1], l) : '')).join('; ') + '.', s.counts ? L.counts + ': ' + m$('c = ' + vec(s.counts, l)) + '.' : null, etaT, L.two].filter(Boolean),
      };
    }
    if (p.kind === 'cbow') {
      return {
        formula: R`h = \tfrac1C\textstyle\sum_i c_i,\quad p = \mathrm{softmax}(h\cdot u_j)`, short: 'CBOW: ' + (s.ctx ? s.ctx.join(' + ') + ' → ' + (W ? W[s.y - 1] : s.y) : E.archShort(p)), task: steps(s.steps, l),
        extra: [L.ctx + ': ' + s.C.map((c, i) => m$('c_{' + (i + 1) + '} = ' + vec(c, l)) + (s.ctx ? ' — ' + quote(s.ctx[i], l) : '')).join('; ') + '.', L.outV + ': ' + s.U.map((u, j) => m$('u_{' + (j + 1) + '} = ' + vec(u, l)) + (W ? ' — ' + quote(W[j], l) : '')).join('; ') + '.', L.right + ': ' + (W ? quote(W[s.y - 1], l) + ' (' + s.y + ')' : s.y) + '. ' + etaT, L.two],
      };
    }
    if (p.kind === 'glove') {
      return {
        formula: R`L = \sum_j f(X_j)\,\bigl(w\cdot\tilde w_j + b + \tilde b_j - \ln X_j\bigr)^2`, short: 'GloVe' + (W ? ': ' + W[0] : ' ' + E.archShort(p)), task: steps(s.steps, l),
        extra: [L.word + (W ? ' ' + quote(W[0], l) : '') + ': ' + m$('w = ' + vec(s.w, l)) + ', ' + m$('b = ' + nt(s.b, l)) + '.', L.ctx + ': ' + s.C.map((c, j) => m$(R`\tilde w_{` + (j + 1) + '} = ' + vec(c, l)) + ', ' + m$(R`\tilde b_{` + (j + 1) + '} = ' + nt(s.B[j], l)) + (W ? ' — ' + quote(W[j + 1], l) : '')).join('; ') + '.', L.xc + ': ' + m$('X = ' + vec(s.X, l)) + ', ' + m$(R`x_{\max} = ` + nt(s.xmax, l)) + '. ' + m$(R`f(X) = \min\bigl(1, (X/x_{\max})^{3/4}\bigr)`) + '.', etaT],
      };
    }
    if (p.kind === 'pos') {
      const h = [L.posT + ': ' + m$('m = ' + s.pos[0]) + ', ' + m$('n = ' + s.pos[1]) + '; ' + m$('d = ' + s.d) + ', ' + L.base + ' ' + m$('B = ' + nt(s.base, l)) + '.'];
      return s.mode === 'rope' ? { formula: R`q' = R(m\,\omega)\,q,\quad k' = R(n\,\omega)\,k`, short: 'RoPE: d = ' + s.d + ', ' + s.pos.join(' / '), task: L.ropeT, extra: h.concat(L.q + ' ' + m$('q = ' + vec(s.q, l)) + ', ' + L.k + ' ' + m$('k = ' + vec(s.k, l)) + '.', L.rad) }
        : { formula: R`p_{m} = \bigl(\sin m\omega_k,\ \cos m\omega_k\bigr)_k,\quad x = e + p_m`, short: 'sin/cos: d = ' + s.d + ', ' + s.pos.join(' / '), task: L.sinT, extra: h.concat(L.emb + ': ' + m$('e = ' + vec(s.e, l)) + '.', L.rad) };
    }
    if (p.kind === 'sent') {
      const nm = (r) => (r === 0 ? 'PAD' : W ? W[r - 1] : String(r));
      return {
        formula: s.sim === 'cos' ? R`j^{*} = \arg\max_j \cos(m_q, m_j)` : R`j^{*} = \arg\max_j\ m_q\cdot m_j`, short: E.archShort(p), task: L.sentT(s.sim === 'cos'),
        extra: [L.table + named(W, l) + ': ' + m$('E = ' + mat(s.E, l)) + '.', s.texts.map((t, i) => (i ? L.doc + ' ' + i : L.q) + ': ' + t.map(nm).join(' ') + (W ? ' ' + m$('(' + t.join(sep(l)) + ')') : '')).join('; ') + '.', L.pool + ': ' + POOL[l][s.pool] + '.', s.texts.some((t) => t.includes(0)) ? L.pad : null, s.cut ? L.cut : null].filter(Boolean),
      };
    }
    const [a, b] = s.norm ? [R`\hat a_i`, R`\hat b_j`] : ['a_i', 'b_j'];
    return {
      formula: R`s_{ij} = \frac{` + a + R`\cdot ` + b + R`}{\tau},\quad L = -\tfrac1B\textstyle\sum_i\ln p_{ii}`, short: 'InfoNCE: ' + E.archShort(p), task: steps(s.steps, l),
      extra: [L.qs + ': ' + s.a.map((q, i) => m$('a_{' + (i + 1) + '} = ' + vec(q, l)) + (W ? ' — ' + quote(W[i], l) : '')).join('; ') + '.', L.ps + ': ' + s.b.map((q, i) => m$('b_{' + (i + 1) + '} = ' + vec(q, l)) + (s.pos ? ' — ' + quote(s.pos[i], l) : '')).join('; ') + '.', L.pr, L.temp + ' ' + m$(R`\tau = ` + nt(s.tau, l)) + '. ' + etaT, [s.norm ? L.normN : '', s.sym ? L.symN : ''].filter(Boolean).join(' ') || null].filter(Boolean),
    };
  }

  /* ------------------------------------ памятка ------------------------------------ */
  const H3 = (t, items) => ({ t, items });
  const HOW = {
    cooc: H3(['Эмбеддинг из счёта', 'An embedding from counting', 'Sanashdan embedding'], [
      ['Посчитайте, сколько раз слова стоят в окне друг друга.', 'Count how many times the words stand in each other’s window.', 'So‘zlar bir-birining oynasida necha marta turishini sanang.'],
      [R`Сравните со случайным: $\mathrm{PMI} = \ln\frac{n_{a,c} D}{N_a N_c}$, отрицательные замените нулём.`, R`Compare with chance: $\mathrm{PMI} = \ln\frac{n_{a,c} D}{N_a N_c}$, replace the negative ones by zero.`, R`Tasodif bilan solishtiring: $\mathrm{PMI} = \ln\frac{n_{a,c} D}{N_a N_c}$, manfiylarini nol qiling.`],
      ['Строка таблицы — вектор слова. У похожих слов похожие соседи, поэтому косинус их строк велик.', 'A row of the table is the word vector. Similar words have similar neighbours, so the cosine of their rows is large.', 'Jadval satri — so‘z vektori. O‘xshash so‘zlarning qo‘shnilari o‘xshash, shuning uchun satrlari kosinusi katta.']]),
    lookup: H3(['Как учится таблица эмбеддингов', 'How an embedding table learns', 'Embeddinglar jadvali qanday o‘rganadi'], [
      ['Возьмите строки таблицы по номерам токенов и усредните их.', 'Take the rows of the table by the token ids and average them.', 'Jadval satrlarini token raqamlari bo‘yicha oling va o‘rtachalang.'],
      [R`Классификатор: $o = hW + b$, вероятность, потери $-\ln p$ верного ответа.`, R`The classifier: $o = hW + b$, the probability, the loss $-\ln p$ of the right answer.`, R`Klassifikator: $o = hW + b$, ehtimollik, to‘g‘ri javobning $-\ln p$ yo‘qotishi.`],
      [R`Назад: $\delta = p - y$, затем градиенты $W$, $h$ и строк $E$: доля $k_r/T$ от градиента $h$.`, R`Back: $\delta = p - y$, then the gradients of $W$, $h$ and of the rows of $E$: the share $k_r/T$ of the gradient of $h$.`, R`Orqaga: $\delta = p - y$, keyin $W$, $h$ va $E$ satrlari gradiyentlari: $h$ gradiyentining $k_r/T$ ulushi.`],
      ['Меняются только строки встретившихся токенов.', 'Only the rows of the tokens that occurred change.', 'Faqat uchragan tokenlar satrlari o‘zgaradi.']]),
    sgns: H3(['Как учится skip-gram', 'How skip-gram learns', 'Skip-gram qanday o‘rganadi'], [
      [R`Оценка пары — $s_j = v\cdot u_j$, вероятность «пара настоящая» — $\sigma(s_j)$.`, R`The score of a pair is $s_j = v\cdot u_j$, the probability that the pair is real is $\sigma(s_j)$.`, R`Juftlik bahosi — $s_j = v\cdot u_j$, «juftlik haqiqiy» ehtimolligi — $\sigma(s_j)$.`],
      [R`Настоящий сосед должен получить 1, шумовые слова — 0: ошибки $\delta_1 = p_1 - 1$, $\delta_j = p_j$.`, R`The real neighbour must get 1, noise words — 0: the errors are $\delta_1 = p_1 - 1$, $\delta_j = p_j$.`, R`Haqiqiy qo‘shni 1, shovqin so‘zlar 0 olishi kerak: xatolar $\delta_1 = p_1 - 1$, $\delta_j = p_j$.`],
      [R`Градиенты: $\partial L/\partial u_j = \delta_j v$, $\partial L/\partial v = \sum_j\delta_j u_j$.`, R`The gradients: $\partial L/\partial u_j = \delta_j v$, $\partial L/\partial v = \sum_j\delta_j u_j$.`, R`Gradiyentlar: $\partial L/\partial u_j = \delta_j v$, $\partial L/\partial v = \sum_j\delta_j u_j$.`],
      ['Шум заменяет softmax по всему словарю: вместо сотен тысяч слов — несколько.', 'The noise replaces a softmax over the whole vocabulary: a few words instead of hundreds of thousands.', 'Shovqin butun lug‘at bo‘yicha softmax o‘rnini bosadi: yuz minglab emas, bir nechta so‘z.']]),
    cbow: H3(['Как учится CBOW', 'How CBOW learns', 'CBOW qanday o‘rganadi'], [
      ['Усредните векторы соседей.', 'Average the vectors of the context words.', 'Qo‘shnilar vektorlarini o‘rtachalang.'],
      [R`Оцените каждое слово словаря: $s_j = h\cdot u_j$, затем softmax.`, R`Score every word of the vocabulary: $s_j = h\cdot u_j$, then softmax.`, R`Lug‘atning har bir so‘zini baholang: $s_j = h\cdot u_j$, keyin softmax.`],
      [R`Назад: $\delta = p - y$; градиент $h$ делится между соседями поровну.`, R`Back: $\delta = p - y$; the gradient of $h$ is split equally among the context words.`, R`Orqaga: $\delta = p - y$; $h$ gradiyenti qo‘shnilar orasida teng bo‘linadi.`]]),
    glove: H3(['Как учится GloVe', 'How GloVe learns', 'GloVe qanday o‘rganadi'], [
      [R`Цель пары — $\ln X$, вес — $f(X) = \min(1, (X/x_{\max})^{3/4})$.`, R`The target of a pair is $\ln X$, the weight is $f(X) = \min(1, (X/x_{\max})^{3/4})$.`, R`Juftlik maqsadi — $\ln X$, vazni — $f(X) = \min(1, (X/x_{\max})^{3/4})$.`],
      [R`Предсказание $s = w\cdot\tilde w + b + \tilde b$, ошибка $e = s - \ln X$, потери $\sum f e^2$.`, R`The prediction $s = w\cdot\tilde w + b + \tilde b$, the error $e = s - \ln X$, the loss $\sum f e^2$.`, R`Bashorat $s = w\cdot\tilde w + b + \tilde b$, xato $e = s - \ln X$, yo‘qotish $\sum f e^2$.`],
      [R`Назад: $\delta = 2fe$ — дальше как в skip-gram, а сдвиги получают $\delta$ без множителя.`, R`Back: $\delta = 2fe$ — then as in skip-gram, and the biases get $\delta$ without a factor.`, R`Orqaga: $\delta = 2fe$ — keyin skip-gramdagidek, siljishlar esa $\delta$ ni ko‘paytuvchisiz oladi.`]]),
    sin: H3(['Синусоидальные позиции', 'Sinusoidal positions', 'Sinusoidal pozitsiyalar'], [
      [R`Частоты $\omega_k = B^{-2(k-1)/d}$, углы $\theta = m\,\omega_k$.`, R`The frequencies $\omega_k = B^{-2(k-1)/d}$, the angles $\theta = m\,\omega_k$.`, R`Chastotalar $\omega_k = B^{-2(k-1)/d}$, burchaklar $\theta = m\,\omega_k$.`],
      ['Каждый угол даёт пару координат: синус и косинус. Вектор позиции прибавляют к эмбеддингу.', 'Every angle gives a pair of coordinates: a sine and a cosine. The position vector is added to the embedding.', 'Har bir burchak koordinatalar juftligini beradi: sinus va kosinus. Pozitsiya vektori embeddingga qo‘shiladi.'],
      [R`$p_m\cdot p_n = \sum_k\cos\bigl((n-m)\omega_k\bigr)$ — зависит только от расстояния.`, R`$p_m\cdot p_n = \sum_k\cos\bigl((n-m)\omega_k\bigr)$ — depends only on the distance.`, R`$p_m\cdot p_n = \sum_k\cos\bigl((n-m)\omega_k\bigr)$ — faqat masofaga bog‘liq.`]]),
    rope: H3(['Поворотные позиции (RoPE)', 'Rotary positions (RoPE)', 'Aylanma pozitsiyalar (RoPE)'], [
      ['Координаты делят на пары, каждая пара — точка на плоскости.', 'The coordinates are split into pairs, every pair is a point on a plane.', 'Koordinatalar juftliklarga bo‘linadi, har bir juftlik — tekislikdagi nuqta.'],
      [R`Запрос поворачивают на $m\omega_k$, ключ — на $n\omega_k$. Длины не меняются.`, R`The query is rotated by $m\omega_k$, the key by $n\omega_k$. The lengths do not change.`, R`So‘rov $m\omega_k$ ga, kalit $n\omega_k$ ga buriladi. Uzunliklar o‘zgarmaydi.`],
      [R`В оценке $q'\cdot k'$ остаётся только разность углов — расстояние между словами.`, R`Only the difference of the angles — the distance between the words — stays in the score $q'\cdot k'$.`, R`$q'\cdot k'$ bahoda faqat burchaklar ayirmasi — so‘zlar orasidagi masofa qoladi.`]]),
    sent: H3(['Как работает поиск по смыслу', 'How semantic search works', 'Ma’no bo‘yicha qidiruv qanday ishlaydi'], [
      ['Сверните векторы токенов каждого текста в один (пулинг), PAD пропустите.', 'Fold the token vectors of every text into one (pooling), skip PAD.', 'Har bir matn tokenlari vektorlarini bittaga yig‘ing (pooling), PAD ni o‘tkazib yuboring.'],
      ['Сравните запрос с каждым текстом: косинус или скалярное произведение.', 'Compare the query with every text: the cosine or the dot product.', 'So‘rovni har bir matn bilan solishtiring: kosinus yoki skalyar ko‘paytma.'],
      ['Ответ — текст с наибольшим сходством. Для единичных векторов оба способа дают один порядок.', 'The answer is the text with the largest similarity. For unit vectors both ways give the same order.', 'Javob — o‘xshashligi eng katta matn. Birlik vektorlar uchun ikkala usul bir xil tartib beradi.']]),
    contrast: H3(['Как учат модели эмбеддингов', 'How embedding models are trained', 'Embedding modellari qanday o‘qitiladi'], [
      [R`Сравните каждый запрос с каждой парой пакета: $s_{ij} = a_i\cdot b_j/\tau$.`, R`Compare every query with every pair of the batch: $s_{ij} = a_i\cdot b_j/\tau$.`, R`Har bir so‘rovni paketdagi har bir juft bilan solishtiring: $s_{ij} = a_i\cdot b_j/\tau$.`],
      ['Softmax по строке; верный ответ — диагональ. Потери — средний минус логарифм диагонали.', 'Softmax over the row; the right answer is the diagonal. The loss is the mean of minus logarithms of the diagonal.', 'Satr bo‘yicha softmax; to‘g‘ri javob — diagonal. Yo‘qotish — diagonal manfiy logarifmlari o‘rtachasi.'],
      [R`Назад: $\delta_{ij} = (p_{ij} - [i=j])/B$, градиенты векторов — с множителем $1/\tau$.`, R`Back: $\delta_{ij} = (p_{ij} - [i=j])/B$, the gradients of the vectors have the factor $1/\tau$.`, R`Orqaga: $\delta_{ij} = (p_{ij} - [i=j])/B$, vektorlar gradiyentlari $1/\tau$ ko‘paytuvchi bilan.`],
      ['Если векторы нормируют, пройдите назад и через длину: у каждой координаты два пути.', 'If the vectors are normalised, go back through the length too: every coordinate has two paths.', 'Vektorlar normallansa, uzunlik orqali ham orqaga o‘ting: har bir koordinataning ikki yo‘li bor.']]),
  };
  const HL = ['Урок', 'Lesson', 'Dars'];
  function howto(p, lang) {
    const i = ix(lang);
    const h = HOW[p.kind === 'pos' ? p.pos.mode : p.kind];
    const items = p.kind === 'contrast' && !p.contrast.norm ? h.items.slice(0, 3) : h.items;
    return { title: h.t[i], items: items.map((x) => x[i]), lesson: '8.3', anchor: null, link: HL[i] + ' 8.3' };
  }

  /* ------------------------------------ смысл шага ------------------------------------ */
  const EX = split({
    cosine: [(c, a, b) => 'Сходство слов «' + a + '» и «' + b + '» — ' + c + '. PPMI не бывает отрицательной, поэтому косинус здесь от 0 до 1.', (c, a, b) => 'The similarity of “' + a + '” and “' + b + '” is ' + c + '. PPMI is never negative, so the cosine here is from 0 to 1.', (c, a, b) => '«' + a + '» va «' + b + '» so‘zlarining o‘xshashligi — ' + c + '. PPMI manfiy bo‘lmaydi, shuning uchun kosinus bu yerda 0 dan 1 gacha.'],
    score: [(n, v) => 'Самая высокая оценка — ' + v + ' (' + n + ').', (n, v) => 'The highest score is ' + v + ' (' + n + ').', (n, v) => 'Eng yuqori baho — ' + v + ' (' + n + ').'],
    score1: [(v) => (v > 0 ? 'Оценка больше нуля: модель склоняется к ответу 1.' : 'Оценка не больше нуля: модель не склоняется к ответу 1.'), (v) => (v > 0 ? 'The score is above zero: the model leans towards the answer 1.' : 'The score is not above zero: the model does not lean towards the answer 1.'), (v) => (v > 0 ? 'Baho noldan katta: model 1 javobiga moyil.' : 'Baho noldan katta emas: model 1 javobiga moyil emas.')],
    probSg: [(a, b) => 'Настоящему соседу модель дала ' + a + ' (нужно 1), самому «убедительному» шуму — ' + b + ' (нужно 0).', (a, b) => 'The model gave ' + a + ' to the real neighbour (1 is needed) and ' + b + ' to the most “convincing” noise word (0 is needed).', (a, b) => 'Model haqiqiy qo‘shniga ' + a + ' berdi (1 kerak), eng «ishonarli» shovqinga — ' + b + ' (0 kerak).'],
    probSoft: [(a, ok) => 'Верному ответу досталось ' + a + (ok ? ' — больше, чем остальным.' : ', и это не самая большая вероятность: есть чему учиться.'), (a, ok) => 'The right answer got ' + a + (ok ? ' — more than the others.' : ', and it is not the largest probability: there is something to learn.'), (a, ok) => 'To‘g‘ri javobga ' + a + ' tegdi' + (ok ? ' — boshqalardan ko‘p.' : ', bu eng katta ehtimollik emas: o‘rganadigan narsa bor.')],
    prob1: [(a) => 'Вероятность верного ответа — ' + a + '.', (a) => 'The probability of the right answer is ' + a + '.', (a) => 'To‘g‘ri javob ehtimolligi — ' + a + '.'],
    loss: [(x, d) => 'Потери ' + x + '.' + (d === null ? '' : d < 0 ? ' Меньше, чем до шага: векторы сдвинулись в нужную сторону.' : R` Больше, чем до шага: шаг $\eta$ слишком велик.`), (x, d) => 'The loss is ' + x + '.' + (d === null ? '' : d < 0 ? ' Smaller than before the step: the vectors moved the right way.' : R` Larger than before the step: the step $\eta$ is too big.`), (x, d) => 'Yo‘qotish ' + x + '.' + (d === null ? '' : d < 0 ? ' Qadamdan oldingidan kichik: vektorlar kerakli tomonga siljidi.' : R` Qadamdan oldingidan katta: $\eta$ qadam juda katta.`)],
    zeroL: [' При полной уверенности в верном ответе было бы 0.', ' Full confidence in the right answer would give 0.', ' To‘g‘ri javobga to‘liq ishonchda 0 bo‘lardi.'],
    zeroG: [' Ноль получился бы, если бы каждое предсказание совпало с логарифмом счёта.', ' It would be zero if every prediction equalled the logarithm of the count.', ' Har bir bashorat son logarifmi bilan mos kelsa, nol bo‘lardi.'],
    gemb: [(u, z, V0) => MC.util.plural(u, 'строка', 'строки', 'строк') + ' из ' + V0 + ' изменится, остальные (' + z + ') получили нулевой градиент. В настоящем словаре из десятков тысяч строк это экономит почти всю работу.', (u, z, V0) => u + ' of ' + V0 + ' rows will change, the other ' + z + ' got a zero gradient. In a real vocabulary of tens of thousands of rows this saves almost all the work.', (u, z, V0) => V0 + ' satrdan ' + u + ' tasi o‘zgaradi, qolgan ' + z + ' tasining gradiyenti nol. O‘n minglab satrli haqiqiy lug‘atda bu deyarli butun ishni tejaydi.'],
    noise: [(a, b, k) => 'Самое частое слово (номер ' + k + ') занимает долю ' + a + ' этих слов, а в шум попадёт с вероятностью ' + b + ': степень 3/4 отдаёт часть шансов редким словам.', (a, b, k) => 'The most frequent word (number ' + k + ') has the share ' + a + ' of these words but gets into the noise with probability ' + b + ': the power 3/4 gives part of the chances to rare words.', (a, b, k) => 'Eng ko‘p uchraydigan so‘z (raqami ' + k + ') bu so‘zlarning ' + a + ' ulushini egallaydi, shovqinga esa ' + b + ' ehtimollik bilan tushadi: 3/4 daraja imkonning bir qismini kam uchraydigan so‘zlarga beradi.'],
    shift: [(v, k) => 'Оба способа дали ' + v + '. Сдвиньте обе позиции на одно и то же число — ответ не изменится: важно только расстояние ' + k + '.', (v, k) => 'Both ways gave ' + v + '. Move both positions by the same number and the answer stays: only the distance ' + k + ' matters.', (v, k) => 'Ikkala usul ham ' + v + ' berdi. Ikkala pozitsiyani bir xil songa siljiting — javob o‘zgarmaydi: faqat ' + k + ' masofa muhim.'],
    pool: [(p) => ({ mean: 'Каждое слово внесло одинаковую долю; порядок слов на ответ не повлиял.', cls: 'Взят один токен. В настоящей модели он к этому времени уже собрал сведения обо всём тексте через внимание.', max: 'Каждая координата пришла от своего слова — того, у которого она самая большая.' }[p]), (p) => ({ mean: 'Every word gave an equal share; the word order did not affect the answer.', cls: 'One token was taken. In a real model it has by now collected information about the whole text through attention.', max: 'Every coordinate came from its own word — the one where it is the largest.' }[p]), (p) => ({ mean: 'Har bir so‘z teng ulush qo‘shdi; so‘zlar tartibi javobga ta’sir qilmadi.', cls: 'Bitta token olindi. Haqiqiy modelda u bu paytgacha diqqat orqali butun matn haqida ma’lumot yig‘ib bo‘lgan.', max: 'Har bir koordinata o‘z so‘zidan keldi — u eng katta bo‘lgan so‘zdan.' }[p])],
    best: [(j, a, w) => 'Поиск вернёт текст ' + j + ': сходство ' + a + '.' + (w ? ' По скалярному произведению победил бы текст ' + w + ': оно растёт и от длины вектора, а косинус смотрит только на направление.' : ''), (j, a, w) => 'The search returns text ' + j + ': the similarity is ' + a + '.' + (w ? ' By the dot product text ' + w + ' would win: it also grows with the length of the vector, while the cosine looks only at the direction.' : ''), (j, a, w) => 'Qidiruv ' + j + '-matnni qaytaradi: o‘xshashlik ' + a + '.' + (w ? ' Skalyar ko‘paytma bo‘yicha ' + w + '-matn yutardi: u vektor uzunligidan ham o‘sadi, kosinus esa faqat yo‘nalishga qaraydi.' : '')],
    sims: [(ok) => (ok ? 'В каждой строке самое большое число — на диагонали: запросы уже узнают свои пары.' : 'Не в каждой строке самое большое число стоит на диагонали: какой-то запрос пока путает пары.'), (ok) => (ok ? 'In every row the largest number is on the diagonal: the queries already recognise their pairs.' : 'Not every row has its largest number on the diagonal: some query still confuses the pairs.'), (ok) => (ok ? 'Har bir satrda eng katta son diagonalda: so‘rovlar o‘z juftlarini allaqachon taniydi.' : 'Har satrda ham eng katta son diagonalda emas: qaysidir so‘rov hali juftlarni adashtiradi.')],
    softr: [(i, v) => 'Труднее всего запросу ' + i + ': своей паре он дал ' + v + '.', (i, v) => 'Query ' + i + ' has the hardest time: it gave its own pair ' + v + '.', (i, v) => i + '-so‘rovga eng qiyin: o‘z juftiga ' + v + ' berdi.'],
    guess: [(b, v) => ' Для сравнения: угадывание наугад дало бы ' + m$(R`\ln ` + b + ' = ' + v) + '.', (b, v) => ' For comparison: random guessing would give ' + m$(R`\ln ` + b + ' = ' + v) + '.', (b, v) => ' Taqqoslash uchun: tavakkal tanlash ' + m$(R`\ln ` + b + ' = ' + v) + ' berardi.'],
  });
  function explain(p, st, lang, K) {
    const L = EX[lang] || EX.ru;
    const type = st.type.replace('em.', '');
    const s = p[p.kind];
    const it = E.runOf(p, st.t);
    const M = it[st.t];
    const g = M.g;
    const v = (x, q = 4) => m$(K.ntex(x, lang, q));
    const names = p.kind === 'sgns' ? (s.words || []).slice(1) : s.words || [];
    const dl = st.t ? g.L - it[st.t - 1].g.L : null;
    if (type === 'cosine') return L.cosine(v(g.c), s.a, s.b);
    if (type === 'score') {
      const os = M.outs.map((_, j) => (p.kind === 'lookup' ? 'o' : 's') + (j + 1));
      if (os.length === 1) return L.score1(g[os[0]]);
      const k = os.reduce((a, b, j) => (g[b] > g[os[a]] ? j : a), 0);
      const nm = p.kind === 'lookup' ? (s.classes || [])[k] : names[k];
      return L.score(nm ? quote(nm, lang) : m$(M.X(os[k])), v(g[os[k]]));
    }
    if (type === 'prob') {
      if (p.kind === 'sgns') return L.probSg(v(g.p1), v(Math.max(...M.outs.slice(1).map((q) => g[q]))));
      if (M.outs.length === 1) return L.prob1(v(s.y ? g.p1 : 1 - g.p1));
      return L.probSoft(v(g['p' + s.y]), M.outs.every((q) => g[q] <= g['p' + s.y]));
    }
    if (type === 'loss') return L.loss(v(g.L, 5), dl) + (dl === null ? L.zeroL : '');
    if (type === 'gerr') return L.loss(v(g.L, 5), dl) + (dl === null ? L.zeroG : '');
    if (type === 'nce') return L.loss(v(g.L, 5), dl) + (dl === null ? L.guess(s.a.length, K.ntex(Math.log(s.a.length), lang, 4)) : '');
    if (type === 'gemb') { const u = new Set(s.ids).size; return L.gemb(u, s.E.length - u, s.E.length); }
    if (type === 'noise') { const k = s.counts.indexOf(Math.max(...s.counts)); return L.noise(v(s.counts[k] / E.seq(s.counts), 3), v(g['q' + (k + 1)], 3), k + 1); }
    if (type === 'shift' || type === 'shiftr') return L.shift(v(g.gs), Math.abs(s.pos[1] - s.pos[0]));
    if (type === 'pool') return L.pool(s.pool);
    if (type === 'best') {
      const ts = s.texts.slice(1).map((_, k) => k + 1);
      const b = ts.reduce((a, c) => (g[M.sc(c + 1)] > g[M.sc(a + 1)] ? c : a));
      const w = ts.reduce((a, c) => (g['g' + (c + 1)] > g['g' + (a + 1)] ? c : a));
      return L.best(b, v(g[M.sc(b + 1)]), w !== b ? w : null);
    }
    if (type === 'sims' || type === 'softr') {
      const I = J(s.a.length);
      if (type === 'sims') return L.sims(I.every((i) => I.every((j) => j === i || g['s' + i + '_' + j] < g['s' + i + '_' + i])));
      const i = I.reduce((a, b) => (g['p' + b + '_' + b] < g['p' + a + '_' + a] ? b : a));
      return L.softr(i, v(g['p' + i + '_' + i]));
    }
    return S[type] && S[type][3] ? S[type][3][ix(lang)] : '';
  }

  /* ------------------------------------ итог ------------------------------------ */
  const SUM = split({
    loss: ['потери', 'loss', 'yo‘qotish'], right: ['верный ответ', 'right answer', 'to‘g‘ri javob'], err: ['ошибки', 'errors', 'xatolar'], what: ['величина', 'quantity', 'kattalik'], val: ['значение', 'value', 'qiymat'], text: ['текст', 'text', 'matn'], diag: ['диагональ', 'diagonal', 'diagonal'],
  });
  function summary(p, lang, K) {
    const ok = (p.st && p.st.ok) || {};
    const done = (k) => ok[k] === 1 || ok[k] === 2;
    const L = SUM[lang] || SUM.ru;
    const s = p[p.kind];
    const v = (x, d = 4) => K.ntex(x, lang, d);
    const list = (a) => '(' + a.map((x) => v(x)).join(sep(lang)) + ')';
    if (!trainable(p.kind)) {
      const M = E.modelOf(p);
      if (p.kind === 'sent') return { head: [L.text, m$(s.sim === 'cos' ? R`\cos` : R`m_q\cdot m_j`)], rows: done('si_0') ? s.texts.slice(1).map((_, k) => [String(k + 1), m$(v(M.g[M.sc(k + 2)]))]) : [] };
      const ids = p.kind === 'cooc' ? [['ra', 'cs_0'], ['rb', 'cs_0'], ['c', 'cs_0']] : [['g', 'sh_0'], ['gs', 'sh_0']];
      return { head: [L.what, L.val], rows: ids.filter((q) => done(q[1])).map(([id]) => [m$(M.X(id)), m$(v(M.g[id]))]) };
    }
    const rows = [];
    const key = p.kind === 'glove' ? 'er_' : 'ls_';
    for (let n = 0; n <= s.steps + LIM.more; n++) {
      if (!done(key + n)) continue;
      const M = E.runOf(p, n)[n];
      const mid = p.kind === 'glove' ? list(M.outs.map((q) => M.g[q])) : p.kind === 'sgns' ? v(M.g.p1) : p.kind === 'contrast' ? list(J(s.a.length).map((i) => M.g['p' + i + '_' + i])) : v(M.outs.length === 1 ? (s.y ? M.g.p1 : 1 - M.g.p1) : M.g['p' + s.y]);
      rows.push([m$(String(n)), m$(mid), m$(v(M.g.L, 5))]);
    }
    return { head: [m$('n'), p.kind === 'glove' ? L.err + ' ' + m$('e') : p.kind === 'contrast' ? L.diag + ' ' + m$('p_{ii}') : L.right + ' ' + m$('p'), L.loss + ' ' + m$('L')], rows };
  }
  const MORE = [
    (n) => (n === 0 ? 'По условию — один прямой и обратный проход.' : 'По условию — ' + (n === 1 ? '1 шаг обучения.' : n + ' шага обучения.')) + R` Хотите дальше — создайте следующий шаг: обновление векторов $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial\theta})$ и новый прямой проход.`,
    (n) => (n === 0 ? 'The problem asks for one forward and backward pass.' : 'The problem asks for ' + (n === 1 ? '1 training step.' : n + ' training steps.')) + R` Want more — create the next step: the update of the vectors $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial\theta})$ and a new forward pass.`,
    (n) => (n === 0 ? 'Shart bo‘yicha — bitta to‘g‘ri va teskari o‘tish.' : 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami.') + R` Davom etmoqchi bo‘lsangiz, keyingi qadamni yarating: vektorlarni yangilash $\theta \leftarrow \theta + (-\eta\,\frac{\partial L}{\partial\theta})$ va yangi to‘g‘ri o‘tish.`,
  ];
  const moreNote = (p, lang) => MORE[ix(lang)](p[p.kind].steps);

  const STR = split({
    title: ['Embedder', 'Embedder', 'Embedder'],
    summary: ['Тренажёр: эмбеддинги вручную — соседства и PPMI, слой эмбеддингов, word2vec, GloVe, позиции и RoPE, поиск по смыслу и контрастное обучение; задачи от ИИ и встроенный набор.', 'Practice page: embeddings by hand — co-occurrence and PPMI, the embedding layer, word2vec, GloVe, positions and RoPE, semantic search and contrastive learning; problems from the AI and a built-in set.', 'Mashq: embeddinglar qo‘lda — qo‘shnichilik va PPMI, embedding qatlami, word2vec, GloVe, pozitsiyalar va RoPE, ma’no bo‘yicha qidiruv va kontrast o‘qitish; AI masalalari va tayyor to‘plam.'],
    levels: [
      [{ name: 'Простой', desc: 'Векторы из двух чисел, без обновлений: слой эмбеддингов, одно шумовое слово, вектор текста, позиции с d = 2.' }, { name: 'Средний', desc: 'Один шаг обучения, повторы токенов, распределение шума, GloVe, RoPE, косинус против произведения.' }, { name: 'Сложный', desc: 'Векторы из трёх чисел, два шага, позиции с d = 4, нормировка и симметричный InfoNCE.' }],
      [{ name: 'Easy', desc: 'Vectors of two numbers without updates: the embedding layer, one noise word, a text vector, positions with d = 2.' }, { name: 'Medium', desc: 'One training step, repeated tokens, the noise distribution, GloVe, RoPE, cosine against dot product.' }, { name: 'Hard', desc: 'Vectors of three numbers, two steps, positions with d = 4, normalisation and symmetric InfoNCE.' }],
      [{ name: 'Oson', desc: 'Ikki sonli vektorlar, yangilashsiz: embedding qatlami, bitta shovqin so‘z, matn vektori, d = 2 pozitsiyalar.' }, { name: 'O‘rta', desc: 'Bitta o‘qitish qadami, token takrorlari, shovqin taqsimoti, GloVe, RoPE, kosinus va ko‘paytma.' }, { name: 'Qiyin', desc: 'Uch sonli vektorlar, ikki qadam, d = 4 pozitsiyalar, normallash va simmetrik InfoNCE.' }],
    ],
    modesHint: [
      { guided: 'каждое промежуточное число отдельно: степени частот, логарифмы, градиент длины', free: 'только главное: вероятности, потери, градиенты и новые векторы' },
      { guided: 'every intermediate number separately: powers of frequencies, logarithms, the gradient of the length', free: 'only the main things: probabilities, the loss, gradients and new vectors' },
      { guided: 'har bir oraliq son alohida: chastotalar darajalari, logarifmlar, uzunlik gradiyenti', free: 'faqat asosiysi: ehtimolliklar, yo‘qotish, gradiyentlar va yangi vektorlar' },
    ],
  });
  LG.forEach((l) => { STR[l].kinds = KIND[l]; STR[l].kindsDesc = KDESC[l]; STR[l].em = { t: T3[l] }; });

  Object.assign(T0, {
    HOW, KIND, KDESC, POOL, statement, howto, explain, summary, moreNote, ix, mat, vec, sep, quote,
    tables: { STR, INTRO, HINT, WRONG: T0.WRONG, NUDGE: T0.NUDGE, FHELP: T0.FHELP, CAT_OF: T0.CAT_OF, CAT_TEXT: T0.CAT_TEXT },
  });
})(typeof window !== 'undefined' ? window : globalThis);
