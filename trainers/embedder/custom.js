/* =====================================================================================
 * Тренажёр «Embedder» — «Своя задача» (MC.embedderCustom) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js; здесь — ядро MC.embedderTrainer._pure, рисунок MC.embViews, ключ хранения
 * mc:embedder-trainer[:язык], разделы #em-order и #em-solve и блоки под шагами задачи (3D-модель, ссылка на лабораторию, разбор
 * по шагам, полная расшифровка, «Что по чему», «Что если»).
 *
 * «Своя задача»: данные обычным текстом, строка — слово и его вектор: «кот: 1 0,5». После черты «|» — сдвиг или счёт пары.
 *   read(kind, s) → {spec, errs}; write(kind, spec, lang) → запись полей: read(write(spec)) даёт те же данные (тест).
 * «Готовый пример» — данные задач набора, «Случайные числа» — randomGood: новые числа к тем же словам, пока задачу не примет
 * validate. «Добавить задачу» проверяет её так же, как задачу от ИИ.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const EM = MC.emb;
  const { ix, split, KIND, KDESC } = MC.embTexts;
  const LG = ['ru', 'en', 'uz'];
  const LIM = EM.LIM;
  const G = () => MC.embedderTrainer._pure;
  const S3 = split({
    title: ['Своя задача', 'Your own problem', 'O‘z masalangiz'], sub: ['Впишите свои слова и векторы — тренажёр сделает из них задачу со всеми шагами и полной расшифровкой.', 'Type your own words and vectors — the trainer turns them into a problem with all the steps and the full decoding.', 'O‘z so‘zlaringiz va vektorlarni yozing — trenajyor ulardan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.'],
    kind: ['Формат', 'Format', 'Format'], ready: ['Готовый пример:', 'A ready example:', 'Tayyor misol:'], random: ['Случайные числа', 'Random numbers', 'Tasodifiy sonlar'], add: ['Добавить задачу', 'Add the problem', 'Masalani qo‘shish'], added: ['Задача добавлена в список.', 'The problem is added to the list.', 'Masala ro‘yxatga qo‘shildi.'], bad: ['Данные не подходят:', 'The data do not fit:', 'Ma’lumotlar mos emas:'],
    noRand: ['Не получилось подобрать числа — попробуйте ещё раз.', 'No suitable numbers were found — try again.', 'Mos sonlar topilmadi — yana urinib ko‘ring.'],
    format: ['Одна строка — одно слово: «кот: 1 0,5». Числа разделяйте пробелами. Векторы — из двух или трёх чисел.', 'One line is one word: “cat: 1 0.5”. Separate the numbers with spaces. Vectors have two or three numbers.', 'Bir satr — bitta so‘z: «mushuk: 1 0,5». Sonlarni bo‘sh joy bilan ajrating. Vektorlar ikki yoki uch sondan.'],
    badNum: [(s) => 'не разобрать число «' + s + '»', (s) => 'cannot read the number “' + s + '”', (s) => '«' + s + '» sonini o‘qib bo‘lmadi'], badWord: [(s) => 'слова «' + s + '» нет в таблице', (s) => 'the word “' + s + '” is not in the table', (s) => '«' + s + '» so‘zi jadvalda yo‘q'], badRow: [(s) => 'строка «' + s + '»: векторы должны быть одной длины', (s) => 'the line “' + s + '”: the vectors must have equal lengths', (s) => '«' + s + '» satri: vektorlar uzunligi bir xil bo‘lishi kerak'],
    name: ['Своя задача: ', 'Your problem: ', 'O‘z masalangiz: '], story: ['Данные задали вы.', 'You chose the data.', 'Ma’lumotlarni siz berdingiz.'], not: [(x) => 'не ' + x, (x) => 'not ' + x, (x) => x + ' emas'],
    f_text: ['Текст', 'Text', 'Matn'], h_text: ['от ' + LIM.tokens[0] + ' до ' + LIM.tokens[1] + ' слов, разных — не больше ' + LIM.vocab, LIM.tokens[0] + ' to ' + LIM.tokens[1] + ' words, at most ' + LIM.vocab + ' different', LIM.tokens[0] + ' tadan ' + LIM.tokens[1] + ' tagacha so‘z, turlilari ' + LIM.vocab + ' tadan oshmasin'], f_ab: ['Сравнить слова', 'Compare the words', 'Solishtiriladigan so‘zlar'], h_ab: ['два слова из текста', 'two words of the text', 'matndagi ikki so‘z'], f_m: ['Окно', 'Window', 'Oyna'],
    f_E: ['Таблица эмбеддингов', 'Embedding table', 'Embedding jadvali'], h_E: ['от 3 до ' + LIM.V + ' строк', '3 to ' + LIM.V + ' lines', '3 tadan ' + LIM.V + ' tagacha satr'], f_ids: ['Текст из слов таблицы', 'A text of the words of the table', 'Jadval so‘zlaridan matn'], h_ids: ['от ' + LIM.T[0] + ' до ' + LIM.T[1] + ' слов, можно с повторами', LIM.T[0] + ' to ' + LIM.T[1] + ' words, repetitions are allowed', LIM.T[0] + ' tadan ' + LIM.T[1] + ' tagacha so‘z, takrorlash mumkin'],
    f_W: ['Классы: веса | сдвиг', 'Classes: weights | bias', 'Sinflar: vaznlar | siljish'], h_W: ['одна строка — сигмоида «да / нет», две или три — softmax', 'one line is a yes / no sigmoid, two or three lines are a softmax', 'bitta satr — «ha / yo‘q» sigmoidasi, ikki yoki uchta — softmax'], f_y: ['Правильный ответ', 'The correct answer', 'To‘g‘ri javob'], h_y: ['класс; у сигмоиды — 1 или 0', 'the class; 1 or 0 for a sigmoid', 'sinf; sigmoidada — 1 yoki 0'],
    f_v: ['Слово в центре', 'The centre word', 'Markazdagi so‘z'], f_U: ['Сосед и слова шума', 'The neighbour and the noise words', 'Qo‘shni va shovqin so‘zlar'], h_U: ['первая строка — настоящий сосед, ещё от 1 до ' + LIM.K + ' — шум', 'the first line is the real neighbour, 1 to ' + LIM.K + ' more are noise', 'birinchi satr — haqiqiy qo‘shni, yana 1 tadan ' + LIM.K + ' tagacha — shovqin'], f_counts: ['Частоты слов для шума', 'Word counts for the noise', 'Shovqin uchun so‘z chastotalari'], h_counts: ['необязательно: от 2 до 4 целых чисел', 'optional: 2 to 4 whole numbers', 'ixtiyoriy: 2 tadan 4 tagacha butun son'],
    f_C: ['Соседи', 'Context words', 'Qo‘shnilar'], h_C: ['от ' + LIM.ctx[0] + ' до ' + LIM.ctx[1] + ' строк', LIM.ctx[0] + ' to ' + LIM.ctx[1] + ' lines', LIM.ctx[0] + ' tadan ' + LIM.ctx[1] + ' tagacha satr'], f_Uv: ['Словарь', 'Vocabulary', 'Lug‘at'], h_Uv: ['от 2 до ' + LIM.vocab + ' строк', '2 to ' + LIM.vocab + ' lines', '2 tadan ' + LIM.vocab + ' tagacha satr'], f_yw: ['Пропущенное слово', 'The missing word', 'Tushib qolgan so‘z'],
    f_w: ['Слово: вектор | сдвиг', 'Word: vector | bias', 'So‘z: vektor | siljish'], f_Cg: ['Пары: вектор | сдвиг | сколько раз рядом', 'Pairs: vector | bias | co-occurrences', 'Juftlar: vektor | siljish | necha marta yonma-yon'], h_Cg: ['от 1 до ' + LIM.glove + ' строк', '1 to ' + LIM.glove + ' lines', '1 tadan ' + LIM.glove + ' tagacha satr'], f_xmax: ['Порог x_max', 'Threshold x_max', 'x_max chegarasi'],
    f_mode: ['Способ', 'Method', 'Usul'], sin: ['Прибавить синусоиды', 'Add sinusoids', 'Sinusoidalarni qo‘shish'], rope: ['Повернуть (RoPE)', 'Rotate (RoPE)', 'Burish (RoPE)'], f_base: ['Основание', 'Base', 'Asos'], f_mn: ['Места m и n', 'Places m and n', 'm va n o‘rinlar'], h_mn: ['два разных целых числа от 0 до 50', 'two different whole numbers from 0 to 50', '0 dan 50 gacha ikki turli butun son'], f_e: ['Эмбеддинг слова', 'Word embedding', 'So‘z embeddingi'], h_e: ['два или четыре числа', 'two or four numbers', 'ikki yoki to‘rtta son'], f_q: ['Запрос q', 'Query q', 'So‘rov q'], f_k: ['Ключ k', 'Key k', 'Kalit k'],
    f_texts: ['Запрос и тексты', 'The query and the texts', 'So‘rov va matnlar'], h_texts: ['первая строка — запрос, ещё две или три — тексты; PAD — пустое место в конце', 'the first line is the query, two or three more are texts; PAD is an empty place at the end', 'birinchi satr — so‘rov, yana ikki yoki uchtasi — matnlar; PAD — oxiridagi bo‘sh joy'], f_pool: ['Свёртка слов', 'Pooling', 'Pooling'], mean: ['среднее', 'mean', 'o‘rtacha'], max: ['максимум', 'maximum', 'maksimum'], cls: ['первый токен', 'first token', 'birinchi token'], f_sim: ['Сходство', 'Similarity', 'O‘xshashlik'], cos: ['косинус', 'cosine', 'kosinus'], dot: ['произведение', 'dot product', 'ko‘paytma'], f_cut: ['Оставить два числа из трёх', 'Keep two numbers of three', 'Uch sondan ikkitasini qoldirish'],
    f_pairs: ['Пары: запрос | его пара', 'Pairs: a query | its pair', 'Juftlar: so‘rov | uning jufti'], h_pairs: ['две или три строки: «яблоко: 1 0 | фрукт: 1 0,5»', 'two or three lines: “apple: 1 0 | fruit: 1 0.5”', 'ikki yoki uch satr: «olma: 1 0 | meva: 1 0,5»'], f_tau: ['Температура τ', 'Temperature τ', 'Harorat τ'], f_norm: ['Привести к длине 1', 'Scale to the length 1', '1 uzunlikka keltirish'], f_sym: ['Потери в обе стороны', 'Loss both ways', 'Ikki tomonlama yo‘qotish'],
    f_eta: ['Шаг обучения η', 'Learning rate η', 'O‘qitish qadami η'], f_steps: ['Шагов обучения', 'Training steps', 'O‘qitish qadamlari'],
    wishesPh: ['Например: слова о погоде, векторы из двух чисел, шум похож на соседа…', 'For example: words about the weather, two-number vectors, noise similar to the neighbour…', 'Masalan: ob-havo haqidagi so‘zlar, ikki sonli vektorlar, shovqin qo‘shniga o‘xshaydi…'],
    chips: [['слова из одной темы', 'круглые числа', 'ошибка модели вначале большая', 'повторённое слово', 'длинный вектор обманывает', 'маленькая температура'], ['words of one topic', 'round numbers', 'a large mistake at first', 'a repeated word', 'a long vector misleads', 'a low temperature'], ['bir mavzudagi so‘zlar', 'yaxlit sonlar', 'boshida model xatosi katta', 'takrorlangan so‘z', 'uzun vektor aldaydi', 'past harorat']],
    backupBad: ['Это не файл тренажёра «Embedder».', 'This is not an Embedder practice file.', 'Bu Embedder mashqining fayli emas.'], docTitle: ['Embedder: задачи', 'Embedder: problems', 'Embedder: masalalar'], space: [['Решение', 'Ответ'], ['Solution', 'Answer'], ['Yechim', 'Javob']],
    memo: [[
      String.raw`Соседства: $\mathrm{PMI} = \ln\dfrac{n\,D}{N_a N_c}$, $\mathrm{PPMI} = \max(0, \mathrm{PMI})$. Косинус: $\cos(a, b) = \dfrac{a\cdot b}{\lVert a\rVert\,\lVert b\rVert}$.`,
      String.raw`Skip-gram: $s_j = v\cdot u_j$, $L = -\ln\sigma(s_1) - \sum_{j>1}\ln\sigma(-s_j)$, $\delta_j = \sigma(s_j) - t_j$, $\partial L/\partial v = \sum_j\delta_j u_j$, $\partial L/\partial u_j = \delta_j v$. Шум: $P(w)\sim n_w^{3/4}$.`,
      String.raw`CBOW и слой эмбеддингов: $h$ — среднее векторов, $p = \mathrm{softmax}(s)$, $\delta = p - y$; каждое слово получает $\frac1C\,\partial L/\partial h$. GloVe: $L = \frac12\sum f(X)\,e^2$, $e = w\cdot c + b + \tilde b - \ln X$, $f = \min\bigl(1, (X/x_{\max})^{3/4}\bigr)$.`,
      String.raw`Позиции: $\omega_k = B^{-2(k-1)/d}$, $p_{2k-1} = \sin m\omega_k$, $p_{2k} = \cos m\omega_k$; RoPE поворачивает пару координат на $m\omega_k$. InfoNCE: $s_{ij} = a_i\cdot b_j/\tau$, $L = -\frac1B\sum_i\ln p_{ii}$, $\delta_{ij} = (p_{ij} - [i = j])/B$.`,
    ], [
      String.raw`Co-occurrence: $\mathrm{PMI} = \ln\dfrac{n\,D}{N_a N_c}$, $\mathrm{PPMI} = \max(0, \mathrm{PMI})$. Cosine: $\cos(a, b) = \dfrac{a\cdot b}{\lVert a\rVert\,\lVert b\rVert}$.`,
      String.raw`Skip-gram: $s_j = v\cdot u_j$, $L = -\ln\sigma(s_1) - \sum_{j>1}\ln\sigma(-s_j)$, $\delta_j = \sigma(s_j) - t_j$, $\partial L/\partial v = \sum_j\delta_j u_j$, $\partial L/\partial u_j = \delta_j v$. Noise: $P(w)\sim n_w^{3/4}$.`,
      String.raw`CBOW and the embedding layer: $h$ is the mean of the vectors, $p = \mathrm{softmax}(s)$, $\delta = p - y$; every word gets $\frac1C\,\partial L/\partial h$. GloVe: $L = \frac12\sum f(X)\,e^2$, $e = w\cdot c + b + \tilde b - \ln X$, $f = \min\bigl(1, (X/x_{\max})^{3/4}\bigr)$.`,
      String.raw`Positions: $\omega_k = B^{-2(k-1)/d}$, $p_{2k-1} = \sin m\omega_k$, $p_{2k} = \cos m\omega_k$; RoPE rotates a pair of coordinates by $m\omega_k$. InfoNCE: $s_{ij} = a_i\cdot b_j/\tau$, $L = -\frac1B\sum_i\ln p_{ii}$, $\delta_{ij} = (p_{ij} - [i = j])/B$.`,
    ], [
      String.raw`Qo‘shnichilik: $\mathrm{PMI} = \ln\dfrac{n\,D}{N_a N_c}$, $\mathrm{PPMI} = \max(0, \mathrm{PMI})$. Kosinus: $\cos(a, b) = \dfrac{a\cdot b}{\lVert a\rVert\,\lVert b\rVert}$.`,
      String.raw`Skip-gram: $s_j = v\cdot u_j$, $L = -\ln\sigma(s_1) - \sum_{j>1}\ln\sigma(-s_j)$, $\delta_j = \sigma(s_j) - t_j$, $\partial L/\partial v = \sum_j\delta_j u_j$, $\partial L/\partial u_j = \delta_j v$. Shovqin: $P(w)\sim n_w^{3/4}$.`,
      String.raw`CBOW va embedding qatlami: $h$ — vektorlar o‘rtachasi, $p = \mathrm{softmax}(s)$, $\delta = p - y$; har bir so‘z $\frac1C\,\partial L/\partial h$ oladi. GloVe: $L = \frac12\sum f(X)\,e^2$, $e = w\cdot c + b + \tilde b - \ln X$, $f = \min\bigl(1, (X/x_{\max})^{3/4}\bigr)$.`,
      String.raw`Pozitsiyalar: $\omega_k = B^{-2(k-1)/d}$, $p_{2k-1} = \sin m\omega_k$, $p_{2k} = \cos m\omega_k$; RoPE koordinatalar juftini $m\omega_k$ ga buradi. InfoNCE: $s_{ij} = a_i\cdot b_j/\tau$, $L = -\frac1B\sum_i\ln p_{ii}$, $\delta_{ij} = (p_{ij} - [i = j])/B$.`,
    ]],
  });
  const STR = (lang) => S3[LG[ix(lang)]];

  /* ------------------------------------ запись ↔ данные ------------------------------------ */
  const lines = (s) => String(s || '').split(/[\n;]+/).map((x) => x.trim()).filter(Boolean);
  function numOf(t, X, errs) { const x = Number(String(t).replace(',', '.').replace(/[−–]/g, '-')); if (String(t).trim() === '' || !Number.isFinite(x)) { errs.push(X.badNum(String(t))); return NaN; } return x; }
  /** «кот: 1 0,5» → {w, v}; без двоеточия — слово пустое. */
  function rowOf(t, X, errs) {
    const k = t.lastIndexOf(':');
    const w = k >= 0 ? t.slice(0, k).trim() : '';
    return { w, v: t.slice(k + 1).trim().split(/\s+/).filter(Boolean).map((x) => numOf(x, X, errs)) };
  }
  function tableOf(s, X, errs) {
    const rows = lines(s).map((t) => ({ t, parts: t.split('|') })).map((q) => Object.assign(rowOf(q.parts[0], X, errs), { t: q.t, more: q.parts.slice(1).map((z) => z.trim()) }));
    rows.forEach((r) => { if (r.v.length !== rows[0].v.length) errs.push(X.badRow(r.t)); });
    return rows;
  }
  const named = (rows) => (rows.every((r) => r.w) ? rows.map((r) => r.w) : null);
  /** Слово таблицы (или номер строки) → номер строки с единицы. */
  function refOf(t, rows, X, errs) {
    const k = rows.findIndex((r) => r.w && r.w.toLowerCase() === String(t).toLowerCase());
    if (k >= 0) return k + 1;
    if (/^\d+$/.test(t)) return +t;
    errs.push(X.badWord(t));
    return NaN;
  }
  function read(kind, s, lang) {
    const X = STR(lang);
    const errs = [];
    const n = (t) => numOf(t, X, errs);
    const hyp = () => ({ eta: n(s.eta), steps: +s.steps });
    const W = (o, k, w) => (w ? Object.assign(o, { [k]: w }) : o);
    let spec = null;
    if (kind === 'cooc') {
      const [a, b] = String(s.ab || '').trim().split(/[\s,]+/);
      spec = { tokens: String(s.text || '').trim().split(/\s+/).filter(Boolean), m: +s.m, a: a || '', b: b || '' };
    } else if (kind === 'lookup') {
      const E = tableOf(s.E, X, errs);
      const C = tableOf(s.W, X, errs);
      const d = E.length ? E[0].v.length : 0;
      const y = String(s.y == null ? '' : s.y).trim();
      spec = Object.assign({ E: E.map((r) => r.v), ids: String(s.ids || '').trim().split(/\s+/).filter(Boolean).map((t) => refOf(t, E, X, errs)), W: EM.J(d).map((i) => C.map((r) => r.v[i - 1])), b: C.map((r) => (r.more[0] ? n(r.more[0]) : 0)), y: C.length === 1 ? (y === '0' ? 0 : 1) : refOf(y, C, X, errs) }, hyp());
      W(spec, 'words', named(E));
      W(spec, 'classes', C.length === 1 ? (C[0].w ? [X.not(C[0].w), C[0].w] : null) : named(C));
    } else if (kind === 'sgns') {
      const v = tableOf(s.v, X, errs).slice(0, 1);
      const U = tableOf(s.U, X, errs);
      spec = Object.assign({ v: v.length ? v[0].v : [], U: U.map((r) => r.v) }, hyp());
      const c = String(s.counts || '').trim();
      if (c) spec.counts = c.split(/\s+/).map(n);
      W(spec, 'words', named(v.concat(U)));
    } else if (kind === 'cbow') {
      const C = tableOf(s.C, X, errs);
      const U = tableOf(s.U, X, errs);
      spec = Object.assign({ C: C.map((r) => r.v), U: U.map((r) => r.v), y: refOf(String(s.y || '').trim(), U, X, errs) }, hyp());
      W(W(spec, 'words', named(U)), 'ctx', named(C));
    } else if (kind === 'glove') {
      const w = tableOf(s.w, X, errs).slice(0, 1);
      const C = tableOf(s.C, X, errs);
      spec = Object.assign({ w: w.length ? w[0].v : [], b: w.length && w[0].more[0] ? n(w[0].more[0]) : 0, C: C.map((r) => r.v), B: C.map((r) => (r.more[0] ? n(r.more[0]) : 0)), X: C.map((r) => n(r.more[1] || '')), xmax: n(s.xmax) }, hyp());
      W(spec, 'words', named(w.concat(C)));
    } else if (kind === 'pos') {
      const vec = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).map(n);
      const at = vec(s.mn);
      spec = s.mode === 'rope' ? { mode: 'rope', d: vec(s.q).length, base: n(s.base), pos: at, q: vec(s.q), k: vec(s.k) } : { mode: 'sin', d: vec(s.e).length, base: n(s.base), pos: at, e: vec(s.e) };
    } else if (kind === 'sent') {
      const E = tableOf(s.E, X, errs);
      const T = lines(s.texts).map((t) => t.split(/\s+/).map((x) => (x.toUpperCase() === 'PAD' ? 0 : refOf(x, E, X, errs))));
spec = { E: E.map((r) => r.v), texts: T, pool: s.pool, sim: s.sim };
      if (s.cut) spec.cut = 2;
      W(spec, 'words', named(E));
    } else {
      const P = lines(s.pairs).map((t) => { const [x, y] = t.split('|'); return [rowOf(x, X, errs), rowOf(y || '', X, errs)]; });
      spec = Object.assign({ a: P.map((q) => q[0].v), b: P.map((q) => q[1].v), tau: n(s.tau), norm: !!s.norm, sym: !!s.sym }, hyp());
      W(W(spec, 'words', named(P.map((q) => q[0]))), 'pos', named(P.map((q) => q[1])));
    }
    return { spec, errs: [...new Set(errs)] };
  }
  function write(kind, q, lang) {
    const nf = (v) => { const s = String(v); return ix(lang) === 1 ? s : s.replace('.', ','); };
    const vec = (v) => v.map(nf).join(' ');
    const row = (w, v, ...m) => (w ? w + ': ' : '') + vec(v) + m.map((x) => ' | ' + nf(x)).join('');
    // слова из нескольких частей не разобрать в строке текста: ссылка на строку — номером
    const ref = (words, r) => (words && !/\s/.test(words[r - 1]) ? words[r - 1] : String(r));
    const hy = { eta: nf(q.eta), steps: q.steps };
    const w = q.words || [];
    return {
      cooc: () => ({ text: q.tokens.join(' '), ab: q.a + ' ' + q.b, m: q.m }),
      lookup: () => Object.assign({ E: q.E.map((v, i) => row(w[i], v)).join('\n'), ids: q.ids.map((r) => ref(q.words, r)).join(' '), W: q.b.map((b, c) => row((q.classes || [])[q.b.length === 1 ? 1 : c], q.W.map((r) => r[c]), b)).join('\n'), y: q.b.length === 1 ? String(q.y) : ref(q.classes, q.y) }, hy),
      sgns: () => Object.assign({ v: row(w[0], q.v), U: q.U.map((v, i) => row(w[i + 1], v)).join('\n'), counts: q.counts ? q.counts.join(' ') : '' }, hy),
      cbow: () => Object.assign({ C: q.C.map((v, i) => row((q.ctx || [])[i], v)).join('\n'), U: q.U.map((v, i) => row(w[i], v)).join('\n'), y: ref(q.words, q.y) }, hy),
      glove: () => Object.assign({ w: row(w[0], q.w, q.b), C: q.C.map((v, i) => row(w[i + 1], v, q.B[i], q.X[i])).join('\n'), xmax: nf(q.xmax) }, hy),
      pos: () => ({ mode: q.mode, base: nf(q.base), mn: q.pos.join(' '), e: vec(q.e || q.q), q: vec(q.q || q.e), k: vec(q.k || q.e.slice().reverse()) }),
      sent: () => ({ E: q.E.map((v, i) => row(w[i], v)).join('\n'), texts: q.texts.map((t) => t.map((r) => (r ? ref(q.words, r) : 'PAD')).join(' ')).join('\n'), pool: q.pool, sim: q.sim, cut: !!q.cut }),
      contrast: () => Object.assign({ pairs: q.a.map((v, i) => row(w[i], v) + ' | ' + row((q.pos || [])[i], q.b[i])).join('\n'), tau: nf(q.tau), norm: q.norm, sym: q.sym }, hy),
    }[kind]();
  }
  const presetsOf = (kind, lang) => G().bankProblems(LG[ix(lang)]).filter((p) => p.kind === kind);
  function short(kind, q) {
    const w = kind === 'cooc' ? [q.a, q.b] : kind === 'pos' ? [(q.mode === 'rope' ? 'RoPE ' : 'sin/cos ') + q.pos.join(', ')] : kind === 'cbow' ? (q.ctx || []) : q.words || [];
    return w.slice(0, 3).join(', ').slice(0, 44) || EM.archShort({ kind, [kind]: q });
  }
  function make(kind, spec, lang) {
    const X = STR(lang);
    return G().validate({ kind, level: 2, title: X.name, story: X.story, idea: KDESC[LG[ix(lang)]][kind], [kind]: spec }, LG[ix(lang)], { source: 'custom' });
  }
  function problemOf(kind, s, lang) {
    const r = read(kind, s, lang);
    if (r.errs.length) return { ok: false, errors: r.errs };
    const v = make(kind, r.spec, lang);
    if (v.ok) v.problem.title = STR(lang).name + short(kind, v.problem[kind]);
    return v;
  }

  /* ------------------------------------ случайные числа ------------------------------------ */
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (v) => v[rnd(v.length)];
  function randomSpec(kind, lang) {
    const q = EM.clone(pick(presetsOf(kind, lang))[kind]);
    const r = () => (rnd(7) - 3) / 2 || 0.5; // половинки от −1,5 до 1,5
    const mat = (m) => m.map((v) => v.map(r));
    if (kind === 'cooc') { const t = q.tokens.slice(); for (let i = t.length - 1; i > 0; i--) { const j = rnd(i + 1); [t[i], t[j]] = [t[j], t[i]]; } return Object.assign(q, { tokens: t, m: 1 + rnd(2) }); }
    if (kind === 'lookup') return Object.assign(q, { E: mat(q.E), W: mat(q.W), b: q.b.map(() => pick([0, 0, 0.5, -0.5])), ids: q.ids.map(() => 1 + rnd(q.E.length)), y: q.b.length === 1 ? rnd(2) : 1 + rnd(q.b.length) });
    if (kind === 'sgns') return Object.assign(q, { v: q.v.map(r), U: mat(q.U) });
    if (kind === 'cbow') return Object.assign(q, { C: mat(q.C), U: mat(q.U), y: 1 + rnd(q.U.length) });
    if (kind === 'glove') return Object.assign(q, { w: q.w.map(r), C: mat(q.C), B: q.B.map(() => pick([0, 0.5, 1])), b: pick([0, 0.5]), X: q.X.map(() => pick([1, 2, 4, 8, 10, 16, 25, 50, 81, 100, 150])) });
    if (kind === 'pos') { const m = rnd(8); Object.assign(q, { pos: [m, m + 1 + rnd(6)] }); ['e', 'q', 'k'].forEach((c) => { if (q[c]) q[c] = q[c].map(r); }); return q; }
    if (kind === 'sent') return Object.assign(q, { E: mat(q.E), pool: pick(['mean', 'mean', 'max', 'cls']), sim: pick(['cos', 'cos', 'dot']) });
    return Object.assign(q, { a: mat(q.a), b: mat(q.b), tau: pick([0.5, 1, 2]), norm: !rnd(3), sym: !rnd(2) });
  }
  function randomGood(kind, lang) {
    for (let k = 0; k < 80; k++) { const q = randomSpec(kind, lang); if (make(kind, q, lang).ok) return write(kind, q, lang); }
    return null;
  }

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const X = STR(lang);
    const KEYC = 'embedder-custom' + (ix(lang) ? ':' + LG[ix(lang)] : '');
    const st = Object.assign({ kind: 'sgns', d: {} }, MC.storage.get(KEYC, null) || {});
    if (!EM.KINDS.includes(st.kind)) st.kind = 'sgns';
    const preset = (i) => write(st.kind, presetsOf(st.kind, lang)[i][st.kind], lang);
    const data = () => (st.d[st.kind] = Object.assign(preset(0), st.d[st.kind] || {}));
    const keep = () => MC.storage.set(KEYC, st);
    const el = H('details', { class: 'nn-custom tr-card cn-custom tk-custom em-custom' });
    const body = H('div', { class: 'nn-custom-in' });
    el.append(H('summary', { class: 'nn-custom-sum' }, H('b', null, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)), body);
    const msg = H('div', { class: 'nn-custom-msg', 'aria-live': 'polite' });
    const say = (cls, ...ch) => { msg.className = 'nn-custom-msg tr-msg ' + cls; msg.replaceChildren(...ch); };
    const fail = (errs) => say('bad', H('b', null, X.bad), H('ul', null, errs.map((e) => H('li', null, MC.fig.rich(e)))));
    const select = (opts, cur, on, label) => {
      const e = H('select', { class: 'nn-select', 'aria-label': label }, opts.map(([v, t]) => H('option', { value: String(v), selected: String(v) === String(cur) ? '' : null }, t)));
      e.addEventListener('change', () => on(e.value));
      return e;
    };
    function render() {
      const s = data();
      const common = { spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', translate: 'no' };
      const wrap = (k, e, wide, f) => H('label', { class: 'tk-cf' + (wide ? ' wide' : '') }, H('span', { class: 'tr-label' }, X['f_' + (f || k)]), e, X['h_' + (f || k)] ? H('small', null, X['h_' + (f || k)]) : null);
      const line = (k, f) => { const i = H('input', Object.assign({ class: 'tk-txt', type: 'text', value: s[k] == null ? '' : String(s[k]), 'aria-label': X['f_' + (f || k)] }, common)); i.addEventListener('input', () => { s[k] = i.value; keep(); }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }); return wrap(k, i, false, f); };
      const area = (k, n, f) => { const i = H('textarea', Object.assign({ class: 'tk-txt em-ta', rows: String(n), 'aria-label': X['f_' + (f || k)] }, common)); i.value = s[k] || ''; i.addEventListener('input', () => { s[k] = i.value; keep(); }); return wrap(k, i, false, f); };
      const check = (k) => MC.fig.check(X['f_' + k], !!s[k], (v) => { s[k] = v; keep(); }).el;
      const opt = (k, opts, re) => H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, X['f_' + k]), select(opts, s[k], (v) => { s[k] = v; keep(); if (re) render(); }, X['f_' + k]));
      const hy = () => [line('eta'), opt('steps', [0, 1, 2].map((v) => [v, String(v)]))];
      const F = {
        cooc: () => [line('text'), line('ab'), opt('m', [[1, '1'], [2, '2']])],
        lookup: () => [area('E', 5), line('ids'), area('W', 3), line('y'), ...hy()],
        sgns: () => [line('v'), area('U', 4), line('counts'), ...hy()],
        cbow: () => [area('C', 3), area('U', 4, 'Uv'), line('y', 'yw'), ...hy()],
        glove: () => [line('w'), area('C', 3, 'Cg'), line('xmax'), ...hy()],
        pos: () => [opt('mode', [['sin', X.sin], ['rope', X.rope]], true), line('mn'), line('base')].concat(s.mode === 'rope' ? [line('q'), line('k')] : [line('e')]),
        sent: () => [area('E', 5), area('texts', 4), opt('pool', ['mean', 'max', 'cls'].map((k) => [k, X[k]])), opt('sim', ['cos', 'dot'].map((k) => [k, X[k]])), check('cut')],
        contrast: () => [area('pairs', 3), line('tau'), ...hy(), check('norm'), check('sym')],
      }[st.kind]();
      const KN = KIND[LG[ix(lang)]];
      const kind = H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, X.kind), select(EM.KINDS.map((k) => [k, KN[k]]), st.kind, (v) => { st.kind = v; msg.replaceChildren(); msg.className = 'nn-custom-msg'; keep(); render(); }, X.kind));
      const put = (d) => { st.d[st.kind] = d; msg.replaceChildren(); msg.className = 'nn-custom-msg'; keep(); render(); };
      const ready = H('div', { class: 'nn-custom-btns' }, H('span', { class: 'tr-label' }, X.ready), presetsOf(st.kind, lang).map((p, i) => MC.ui.button(p.title, { small: true, onclick: () => put(preset(i)) })));
      const rand = MC.ui.button(X.random, { small: true, icon: 'reset', onclick: () => { const r = randomGood(st.kind, lang); if (!r) say('bad', X.noRand); else put(r); } });
      const add = MC.ui.button(X.add, { kind: 'primary', icon: 'plus', onclick: submit });
      body.replaceChildren(...[kind, H('p', { class: 'tr-note-small' }, KDESC[LG[ix(lang)]][st.kind].includes('$') ? MC.fig.rich(KDESC[LG[ix(lang)]][st.kind]) : KDESC[LG[ix(lang)]][st.kind]), ready, ['cooc', 'pos'].includes(st.kind) ? null : H('p', { class: 'tr-note-small' }, X.format), H('div', { class: 'tk-cfs em-cfs' }, F), H('div', { class: 'nn-custom-btns' }, rand, add), msg].filter(Boolean));
    }
    function submit() {
      const r = problemOf(st.kind, data(), lang);
      if (!r.ok) return fail(r.errors);
      say('ok', H('span', null, X.added));
      return ctx.add([r.problem]);
    }
    el.addEventListener('toggle', () => { if (el.open && !body.childNodes.length) render(); });
    return el;
  }
  MC.embedderCustom = { panel, STR: S3, read, write, problemOf, presetsOf, randomSpec, randomGood };

  const UI = {};
  LG.forEach((l) => { const X = S3[l]; UI[l] = { wishesPh: X.wishesPh, wishChips: X.chips, backupBad: X.backupBad, pr: { docTitle: X.docTitle, memo: X.memo, space: X.space } }; });
  MC.trainerConf = {
    core: MC.embedderTrainer._pure, views: MC.embViews, store: 'embedder-trainer', host: 'em', lessons: ['8.1', '8.3'], file: 'embedder-', ui: UI,
    cardExtra: (p, ctx) => {
      const parts = [
        MC.emb3D && MC.emb3D.mount(p, ctx),
        MC.embedderLab && MC.embedderLab.cardLink(p, ctx),
        MC.nnWalkP && MC.nnWalkP.mount(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.embViews })),
        MC.nnWbw && EM.trainable(p.kind) && MC.nnWbw.mount(p, ctx),
        MC.embDep && MC.embDep.mount(p, ctx),
      ].filter(Boolean);
      if (parts.length < 2) return parts[0] || null;
      return {
        el: H('div', { class: 'nn-extra' }, parts.map((x) => x.el)),
        update: (key) => parts.forEach((x) => x.update && x.update(key)),
        destroy: () => parts.forEach((x) => x.destroy && x.destroy()),
      };
    },
    orderExtra: (ctx) => panel(ctx),
  };
})(typeof window !== 'undefined' ? window : globalThis);
