/* =====================================================================================
 * Тренажёр «Функции потерь» — «Своя задача» (MC.lossCustom) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js; здесь — ядро MC.lossTrainer._pure, рисунок MC.lossViews, ключ хранения
 * mc:loss-trainer[:язык], разделы #ls-order и #ls-solve и блоки под шагами задачи (поверхность в 3D, ссылка на лабораторию,
 * разбор по шагам, полная расшифровка, «Что по чему», «Что если»).
 *
 * «Своя задача»: числа обычным текстом через пробел, у классов и распределений — строка «кот: 0,5 1 | 0».
 *   read(kind, s) → {spec, errs}; write(kind, spec, lang) → запись полей: read(write(spec)) даёт те же данные (тест).
 * «Готовый пример» — данные задач набора, «Случайные числа» — randomGood: новые числа того же вида, пока задачу не примет
 * validate. «Добавить задачу» проверяет её так же, как задачу от ИИ.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const LS = MC.loss;
  const { ix, split, KIND, KDESC } = MC.lossTexts;
  const LG = ['ru', 'en', 'uz'];
  const LIM = LS.LIM;
  const G = () => MC.lossTrainer._pure;
  const S3 = split({
    title: ['Своя задача', 'Your own problem', 'O‘z masalangiz'],
    sub: ['Впишите свои числа — тренажёр сделает из них задачу со всеми шагами и полной расшифровкой.', 'Type your own numbers — the trainer turns them into a problem with all the steps and the full decoding.', 'O‘z sonlaringizni yozing — trenajyor ulardan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.'],
    kind: ['Формат', 'Format', 'Format'],
    ready: ['Готовый пример:', 'A ready example:', 'Tayyor misol:'],
    random: ['Случайные числа', 'Random numbers', 'Tasodifiy sonlar'],
    add: ['Добавить задачу', 'Add the problem', 'Masalani qo‘shish'],
    added: ['Задача добавлена в список.', 'The problem is added to the list.', 'Masala ro‘yxatga qo‘shildi.'],
    bad: ['Данные не подходят:', 'The data do not fit:', 'Ma’lumotlar mos emas:'],
    noRand: ['Не получилось подобрать числа — попробуйте ещё раз.', 'No suitable numbers were found — try again.', 'Mos sonlar topilmadi — yana urinib ko‘ring.'],
    format: ['Числа разделяйте пробелами: «1 2,5 −3».', 'Separate the numbers with spaces: “1 2.5 −3”.', 'Sonlarni bo‘sh joy bilan ajrating: «1 2,5 −3».'],
    name: ['Своя задача: ', 'Your problem: ', 'O‘z masalangiz: '],
    story: ['Данные задали вы.', 'You chose the data.', 'Ma’lumotlarni siz berdingiz.'],
    f_f: ['Вид потерь', 'Form of the loss', 'Yo‘qotish ko‘rinishi'],
    quad: ['a·(w − c)² + d', 'a·(w − c)² + d', 'a·(w − c)² + d'],
    well: ['две ямы: a·(w² − c)² + d', 'two wells: a·(w² − c)² + d', 'ikki chuqur: a·(w² − c)² + d'],
    quad2: ['два веса', 'two weights', 'ikki vazn'],
    f_a: ['Крутизна a', 'Steepness a', 'Tiklik a'],
    f_c: ['Число c', 'Number c', 'c soni'],
    h_c: ['у чаши — место дна; у двух ям — квадрат места дна', 'for the bowl the place of the bottom; for two wells its square', 'kosada — tub o‘rni; ikki chuqurda — uning kvadrati'],
    f_d: ['Высота дна d', 'Height of the bottom d', 'Tub balandligi d'],
    f_w: ['Вес w', 'Weight w', 'Vazn w'],
    h_w: ['у двух весов — два числа, у a и c тоже', 'with two weights two numbers, and the same for a and c', 'ikki vaznda ikki son, a va c da ham'],
    f_h: ['Проба h', 'Probe h', 'Sinov h'],
    h_h: ['по модулю от 0,0001 до 1; может быть отрицательной', 'from 0.0001 to 1 in absolute value; may be negative', 'moduli 0,0001 dan 1 gacha; manfiy bo‘lishi mumkin'],
    f_loss: ['Функция потерь', 'Loss function', 'Yo‘qotish funksiyasi'],
    f_x: ['Входы x', 'Inputs x', 'Kirishlar x'],
    f_y: ['Правильные ответы y', 'Right answers y', 'To‘g‘ri javoblar y'],
    h_pts: ['от 1 до 4 чисел', '1 to 4 numbers', '1 tadan 4 tagacha son'],
    f_b: ['Сдвиг b', 'Bias b', 'Siljish b'],
    f_kappa: ['Порог κ', 'Threshold κ', 'Chegara κ'],
    f_tau: ['Квантиль τ', 'Quantile τ', 'Kvantil τ'],
    h_tau: ['между 0 и 1', 'between 0 and 1', '0 va 1 orasida'],
    f_wv: ['Веса w', 'Weights w', 'Vaznlar w'],
    h_xv: ['одно или два числа, у весов столько же', 'one or two numbers, the same count of weights', 'bir yoki ikki son, vaznlar ham shuncha'],
    f_y1: ['Правильный ответ y', 'The right answer y', 'To‘g‘ri javob y'],
    h_y1: ['1 или 0', '1 or 0', '1 yoki 0'],
    f_omega: ['Вес ответа ω', 'Weight of the answer ω', 'Javob vazni ω'],
    f_alpha: ['Множитель α', 'Factor α', 'Ko‘paytuvchi α'],
    f_gamma: ['Показатель γ', 'Exponent γ', 'Ko‘rsatkich γ'],
    h_gamma: ['от 1 до 5', 'from 1 to 5', '1 dan 5 gacha'],
    f_eps: ['Сглаживание ε', 'Smoothing ε', 'Silliqlash ε'],
    h_eps: ['меньше 0,5', 'less than 0.5', '0,5 dan kichik'],
    f_z: ['Оценка нейрона z', 'Score of the neuron z', 'Neyron bahosi z'],
    h_z: ['от −8 до 8', 'from −8 to 8', '−8 dan 8 gacha'],
    f_rows: ['Классы: веса | сдвиг', 'Classes: weights | bias', 'Sinflar: vaznlar | siljish'],
    h_rows: ['от 2 до 4 строк: «кот: 0,5 0 | 0»; весов столько же, сколько входов', '2 to 4 lines: “cat: 0.5 0 | 0”; as many weights as inputs', '2 tadan 4 tagacha satr: «mushuk: 0,5 0 | 0»; vaznlar kirishlar soniga teng'],
    f_yc: ['Правильный класс', 'The right class', 'To‘g‘ri sinf'],
    h_yc: ['название или номер строки', 'the name or the number of the line', 'nomi yoki satr raqami'],
    f_oms: ['Веса классов ω', 'Class weights ω', 'Sinf vaznlari ω'],
    h_oms: ['пусто — без весов; вместе со сглаживанием нельзя', 'empty means no weights; cannot be combined with smoothing', 'bo‘sh — vaznsiz; silliqlash bilan birga bo‘lmaydi'],
    f_epm: ['Сглаживание ε', 'Smoothing ε', 'Silliqlash ε'],
    h_epm: ['пусто — без сглаживания', 'empty means no smoothing', 'bo‘sh — silliqlashsiz'],
    f_dist: ['Исходы: p | q', 'Outcomes: p | q', 'Natijalar: p | q'],
    h_dist: ['от 2 до 4 строк: «орёл: 0,5 | 0,8»; каждый столбец в сумме даёт 1', '2 to 4 lines: “heads: 0.5 | 0.8”; each column sums to 1', '2 tadan 4 tagacha satr: «gerb: 0,5 | 0,8»; har ustun yig‘indisi 1'],
    f_px: ['Признаки пикселей x', 'Pixel features x', 'Piksel belgilari x'],
    f_py: ['Метки пикселей y', 'Pixel labels y', 'Piksel belgilanishi y'],
    h_px: ['от 2 до 4 чисел', '2 to 4 numbers', '2 tadan 4 tagacha son'],
    h_py: ['0 или 1, хотя бы одна единица', '0 or 1, at least one of them is 1', '0 yoki 1, kamida bittasi 1'],
    f_epd: ['Добавка ε', 'Addend ε', 'Qo‘shimcha ε'],
    f_vecs: ['Якорь, похожий, чужой', 'Anchor, positive, negative', 'Langar, o‘xshash, begona'],
    h_vecs: ['три строки по два числа: «Анна: 0 0»', 'three lines of two numbers: “Anna: 0 0”', 'uch satr, ikkitadan son: «Anna: 0 0»'],
    f_m: ['Зазор m', 'Margin m', 'Zaxira m'],
    f_eta: ['Шаг обучения η', 'Learning rate η', 'O‘qitish qadami η'],
    f_steps: ['Шагов обучения', 'Training steps', 'O‘qitish qadamlari'],
    wishesPh: ['Например: потери растут влево, круглые числа, шаг слишком большой…', 'For example: the loss grows to the left, round numbers, the step is too large…', 'Masalan: yo‘qotish chapga o‘sadi, yaxlit sonlar, qadam juda katta…'],
    backupBad: ['Это не файл тренажёра «Функции потерь».', 'This is not a “Loss functions” practice file.', 'Bu «Yo‘qotish funksiyalari» mashqining fayli emas.'],
    docTitle: ['Функции потерь: задачи', 'Loss functions: problems', 'Yo‘qotish funksiyalari: masalalar'],
    badNum: [(s) => 'не разобрать число «' + s + '»', (s) => 'cannot read the number “' + s + '”', (s) => '«' + s + '» sonini o‘qib bo‘lmadi'],
    badLen: [(a, b) => a + ': нужно столько же чисел, сколько в поле «' + b + '»', (a, b) => a + ': the count of numbers must be the same as in “' + b + '”', (a, b) => a + ': sonlar «' + b + '» maydonidagicha bo‘lishi kerak'],
    badRows: [(s) => 'строка «' + s + '» записана не по образцу', (s) => 'the line “' + s + '” does not follow the pattern', (s) => '«' + s + '» satri namunaga mos emas'],
    badClass: [(s) => 'класса «' + s + '» нет среди строк', (s) => 'there is no class “' + s + '” among the lines', (s) => 'satrlar orasida «' + s + '» sinfi yo‘q'],
    chips: [['потери растут влево', 'потери растут вправо', 'круглые числа', 'есть выброс', 'шаг слишком большой', 'слабый сигнал', 'редкий класс'], ['the loss grows to the left', 'the loss grows to the right', 'round numbers', 'there is an outlier', 'the step is too large', 'a weak signal', 'a rare class'], ['yo‘qotish chapga o‘sadi', 'yo‘qotish o‘ngga o‘sadi', 'yaxlit sonlar', 'chetlanish bor', 'qadam juda katta', 'kuchsiz signal', 'kam uchraydigan sinf']],
    space: [['Решение', 'Ответ'], ['Solution', 'Answer'], ['Yechim', 'Javob']],
    memo: [[
      String.raw`Сторона роста: $g > 0$ — потери растут вправо, $g < 0$ — влево. Шаг $w_{\text{new}} = w + (-\eta g)$ сам идёт в другую сторону. Прогноз: $\Delta L\approx-\eta g^2$.`,
      String.raw`Регрессия, $e = \hat y - y$: MSE $e^2$, сигнал $2e$; MAE $|e|$, сигнал $\pm1$; Huber — сигнал $e$, но не больше $\kappa$ по модулю. Потери усредняются по примерам.`,
      String.raw`Сигмоида: BCE $-y\ln a - (1-y)\ln(1-a)$ даёт $\partial L/\partial z = a - y$; MSE $(a-y)^2$ даёт $2(a-y)\,a(1-a)$. Softmax с перекрёстной энтропией: $\delta_k = p_k - t_k$.`,
      String.raw`$H(p,q) = H(p) + KL(p\,\|\,q)$. Dice: $1 - \dfrac{2I+\varepsilon}{S+\varepsilon}$. Triplet: $\max(0,\ D_p - D_n + m)$, $D$ — квадрат расстояния.`,
    ], [
      String.raw`The side of growth: with $g > 0$ the loss grows to the right, with $g < 0$ to the left. The step $w_{\text{new}} = w + (-\eta g)$ goes the other way by itself. Forecast: $\Delta L\approx-\eta g^2$.`,
      String.raw`Regression, $e = \hat y - y$: MSE $e^2$, the signal is $2e$; MAE $|e|$, the signal is $\pm1$; Huber gives the signal $e$ but at most $\kappa$ in absolute value. The loss is averaged over the examples.`,
      String.raw`Sigmoid: BCE $-y\ln a - (1-y)\ln(1-a)$ gives $\partial L/\partial z = a - y$; MSE $(a-y)^2$ gives $2(a-y)\,a(1-a)$. Softmax with cross-entropy: $\delta_k = p_k - t_k$.`,
      String.raw`$H(p,q) = H(p) + KL(p\,\|\,q)$. Dice: $1 - \dfrac{2I+\varepsilon}{S+\varepsilon}$. Triplet: $\max(0,\ D_p - D_n + m)$, $D$ is the squared distance.`,
    ], [
      String.raw`O‘sish tomoni: $g > 0$ — yo‘qotish o‘ngga, $g < 0$ — chapga o‘sadi. $w_{\text{new}} = w + (-\eta g)$ qadam o‘zi boshqa tomonga boradi. Bashorat: $\Delta L\approx-\eta g^2$.`,
      String.raw`Regressiya, $e = \hat y - y$: MSE $e^2$, signal $2e$; MAE $|e|$, signal $\pm1$; Huber — signal $e$, lekin moduli $\kappa$ dan oshmaydi. Yo‘qotish misollar bo‘yicha o‘rtachalanadi.`,
      String.raw`Sigmoida: BCE $-y\ln a - (1-y)\ln(1-a)$ dan $\partial L/\partial z = a - y$; MSE $(a-y)^2$ dan $2(a-y)\,a(1-a)$. Softmax va kross-entropiya: $\delta_k = p_k - t_k$.`,
      String.raw`$H(p,q) = H(p) + KL(p\,\|\,q)$. Dice: $1 - \dfrac{2I+\varepsilon}{S+\varepsilon}$. Triplet: $\max(0,\ D_p - D_n + m)$, $D$ — masofa kvadrati.`,
    ]],
  });
  const STR = (lang) => S3[LG[ix(lang)]];

  /* ------------------------------------ запись ↔ данные ------------------------------------ */
  const lines = (s) => String(s || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const blank = (s) => String(s == null ? '' : s).trim() === '';
  function numOf(t, X, errs) { const x = Number(String(t).trim().replace(',', '.').replace(/[−–]/g, '-')); if (blank(t) || !Number.isFinite(x)) { errs.push(X.badNum(String(t == null ? '' : t))); return NaN; } return x; }
  const listOf = (s, X, errs) => { const a = String(s || '').trim().split(/[\s;]+/).filter(Boolean); if (!a.length) errs.push(X.badNum('')); return a.map((t) => numOf(t, X, errs)); };
  /** «кот: 0,5 0 | 0» → {w, parts: [[0.5, 0], [0]]}; без двоеточия — слово пустое. */
  function rowOf(t, X, errs) {
    const k = t.lastIndexOf(':');
    return { t, w: k >= 0 ? t.slice(0, k).trim() : '', parts: t.slice(k + 1).split('|').map((q) => listOf(q, X, errs)) };
  }
  const named = (rows) => (rows.every((r) => r.w) ? rows.map((r) => r.w) : null);
  function read(kind, s, lang) {
    const X = STR(lang);
    const errs = [];
    const num = (k) => numOf(s[k], X, errs);
    const list = (k) => listOf(s[k], X, errs);
    const same = (a, b, na, nb) => { if (a.length !== b.length) errs.push(X.badLen(X['f_' + na], X['f_' + nb])); };
    const table = (k, shape) => lines(s[k]).map((t) => { const r = rowOf(t, X, errs); if (r.parts.length !== shape.length || r.parts.some((q, i) => shape[i] && q.length !== shape[i])) errs.push(X.badRows(t)); return r; });
    const hy = () => ({ eta: num('eta'), steps: Number(s.steps) });
    const spec = {
      grow: () => {
        const q = Object.assign({ f: s.f, a: list('a'), c: list('c'), d: num('d'), w: list('w') }, hy());
        same(q.a, q.w, 'a', 'w');
        same(q.c, q.w, 'c', 'w');
        if (s.f !== 'quad2') q.h = num('h');
        return q;
      },
      reg: () => {
        const q = Object.assign({ loss: s.loss, x: list('x'), y: list('y'), w: num('w'), b: num('b') }, hy());
        same(q.y, q.x, 'y', 'x');
        if (s.loss === 'huber') q.kappa = num('kappa');
        if (s.loss === 'quantile') q.tau = num('tau');
        return q;
      },
      bin: () => {
        const q = Object.assign({ loss: s.loss, x: list('x'), w: list('w'), b: num('b'), y: num('y') }, hy());
        same(q.w, q.x, 'wv', 'x');
        if (s.loss === 'wbce') q.omega = num('omega');
        if (s.loss === 'focal') { q.alpha = num('alpha'); q.gamma = num('gamma'); }
        if (s.loss === 'smooth') q.eps = num('eps');
        return q;
      },
      versus: () => ({ z: num('z'), y: num('y'), eta: num('eta') }),
      multi: () => {
        const x = list('x');
        const rows = table('rows', [x.length, 1]);
        const w = named(rows);
        const t = String(s.y == null ? '' : s.y).trim();
        const at = rows.findIndex((r) => r.w && r.w.toLowerCase() === t.toLowerCase());
        const y = at >= 0 ? at + 1 : Number(t);
        if (!(y >= 1 && y <= rows.length)) errs.push(X.badClass(t));
        const q = Object.assign({ x, W: x.map((_, i) => rows.map((r) => r.parts[0][i])), b: rows.map((r) => (r.parts[1] || [])[0]), y }, hy());
        if (w) q.classes = w;
        if (!blank(s.eps)) q.eps = num('eps');
        if (!blank(s.omega)) { q.omega = list('omega'); same(q.omega, rows, 'oms', 'rows'); }
        return q;
      },
      dist: () => { const r = table('dist', [1, 1]); const w = named(r); return Object.assign({ p: r.map((q) => q.parts[0][0]), q: r.map((q) => (q.parts[1] || [])[0]) }, w ? { labels: w } : {}); },
      dice: () => { const q = Object.assign({ x: list('x'), y: list('y'), w: num('w'), b: num('b'), eps: num('eps') }, hy()); same(q.y, q.x, 'py', 'px'); return q; },
      triplet: () => {
        const r = table('vecs', [2]);
        if (r.length !== 3) errs.push(X.h_vecs);
        const w = named(r);
        const v = (i) => (r[i] ? r[i].parts[0] : []);
        return Object.assign({ a: v(0), p: v(1), n: v(2), m: num('m') }, hy(), w ? { labels: w } : {});
      },
    }[kind]();
    return { spec, errs: [...new Set(errs)] };
  }
  function write(kind, q, lang) {
    const nf = (v) => { const t = String(v).replace('-', '−'); return LG[ix(lang)] === 'en' ? t : t.replace('.', ','); };
    const vec = (a) => a.map(nf).join(' ');
    const lab = (w, i) => (w && w[i] ? w[i] + ': ' : '');
    const hy = { eta: nf(q.eta), steps: String(q.steps) };
    return {
      grow: () => Object.assign({ f: q.f, a: vec(q.a), c: vec(q.c), d: nf(q.d), w: vec(q.w), h: nf(q.h == null ? 0.01 : q.h) }, hy),
      reg: () => Object.assign({ loss: q.loss, x: vec(q.x), y: vec(q.y), w: nf(q.w), b: nf(q.b), kappa: nf(q.kappa || 1), tau: nf(q.tau || 0.9) }, hy),
      bin: () => Object.assign({ loss: q.loss, x: vec(q.x), w: vec(q.w), b: nf(q.b), y: String(q.y), omega: nf(q.omega || 5), alpha: nf(q.alpha || 1), gamma: nf(q.gamma || 2), eps: nf(q.eps || 0.1) }, hy),
      versus: () => ({ z: nf(q.z), y: String(q.y), eta: nf(q.eta) }),
      multi: () => Object.assign({ x: vec(q.x), rows: q.b.map((b, j) => lab(q.classes, j) + vec(q.W.map((r) => r[j])) + ' | ' + nf(b)).join('\n'), y: q.classes ? q.classes[q.y - 1] : String(q.y), eps: q.eps ? nf(q.eps) : '', omega: q.omega ? vec(q.omega) : '' }, hy),
      dist: () => ({ dist: q.p.map((v, i) => lab(q.labels, i) + nf(v) + ' | ' + nf(q.q[i])).join('\n') }),
      dice: () => Object.assign({ x: vec(q.x), y: vec(q.y), w: nf(q.w), b: nf(q.b), eps: nf(q.eps) }, hy),
      triplet: () => Object.assign({ vecs: [q.a, q.p, q.n].map((v, i) => lab(q.labels, i) + vec(v)).join('\n'), m: nf(q.m) }, hy),
    }[kind]();
  }
  const presetsOf = (kind, lang) => G().bankProblems(LG[ix(lang)]).filter((p) => p.kind === kind);
  const short = (kind, q) => (q.classes || q.labels ? (q.classes || q.labels).join(', ').slice(0, 44) : LS.archShort({ kind, [kind]: q }));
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
    const q = LS.clone(pick(presetsOf(kind, lang))[kind]);
    const r = () => (rnd(9) - 4) / 2; // половинки от −2 до 2
    const nz = () => r() || 1;
    const vec = (a, f) => a.map(f);
    if (q.eta != null) q.eta = pick([0.05, 0.1, 0.1, 0.2, 0.5]);
    if (kind === 'grow') return Object.assign(q, { a: vec(q.a, () => pick([0.5, 1, 1, 2])), c: vec(q.c, () => (q.f === 'well' ? pick([1, 4]) : rnd(5) - 2)), d: pick([0, 0, 1, -1]), w: vec(q.w, () => (rnd(13) - 6) / 2) }, q.f === 'quad2' ? {} : { h: pick([0.1, 0.01, 0.001, -0.1, -0.01]) });
    if (kind === 'reg') return Object.assign(q, { x: vec(q.x, (_, i) => i + 1), y: vec(q.y, () => rnd(10) - 1), w: nz(), b: r() });
    if (kind === 'bin') return Object.assign(q, { x: vec(q.x, nz), w: vec(q.w, nz), b: r(), y: rnd(2) });
    if (kind === 'versus') return Object.assign(q, { z: rnd(15) - 7, y: rnd(2) });
    if (kind === 'multi') return Object.assign(q, { x: vec(q.x, nz), W: q.W.map((v) => vec(v, r)), b: vec(q.b, () => pick([0, 0, 0.5, -0.5])), y: 1 + rnd(q.b.length) });
    if (kind === 'dist') { const part = () => { const n = q.p.length; const a = Array(n).fill(1); for (let i = 0; i < 10 - n; i++) a[rnd(n)]++; return a.map((v) => v / 10); }; return Object.assign(q, { p: part(), q: part() }); }
    if (kind === 'dice') { const y = vec(q.y, () => rnd(2)); y[rnd(y.length)] = 1; return Object.assign(q, { x: vec(q.x, nz), y, w: nz(), b: r() }); }
    return Object.assign(q, { a: [rnd(3) - 1, rnd(3) - 1], p: [rnd(5) - 2, rnd(5) - 2], n: [rnd(5) - 2, rnd(5) - 2], m: pick([0.5, 1, 2]) });
  }

  function randomGood(kind, lang) {
    for (let k = 0; k < 80; k++) { const q = randomSpec(kind, lang); if (make(kind, q, lang).ok) return write(kind, q, lang); }
    return null;
  }

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const X = STR(lang);
    const KEYC = 'loss-custom' + (ix(lang) ? ':' + LG[ix(lang)] : '');
    const st = Object.assign({ kind: 'grow', d: {} }, MC.storage.get(KEYC, null) || {});
    if (!LS.KINDS.includes(st.kind)) st.kind = 'grow';
    const preset = (i) => write(st.kind, presetsOf(st.kind, lang)[i][st.kind], lang);
    const data = () => (st.d[st.kind] = Object.assign(preset(0), st.d[st.kind] || {}));
    const keep = () => MC.storage.set(KEYC, st);
    const el = H('details', { class: 'nn-custom tr-card cn-custom tk-custom em-custom ls-custom' });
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
      const wrap = (k, e, f, h) => { const t = X['h_' + (h == null ? f || k : h)]; return H('label', { class: 'tk-cf' }, H('span', { class: 'tr-label' }, X['f_' + (f || k)]), e, t ? H('small', null, t) : null); };
      const line = (k, f, h) => { const i = H('input', Object.assign({ class: 'tk-txt', type: 'text', value: s[k] == null ? '' : String(s[k]), 'aria-label': X['f_' + (f || k)] }, common)); i.addEventListener('input', () => { s[k] = i.value; keep(); }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }); return wrap(k, i, f, h); };
      const area = (k, n, f) => { const i = H('textarea', Object.assign({ class: 'tk-txt em-ta', rows: String(n), 'aria-label': X['f_' + (f || k)] }, common)); i.value = s[k] || ''; i.addEventListener('input', () => { s[k] = i.value; keep(); }); return wrap(k, i, f); };
      const opt = (k, opts, re) => H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, X['f_' + k]), select(opts, s[k], (v) => { s[k] = v; keep(); if (re) render(); }, X['f_' + k]));
      const hy = () => [line('eta'), opt('steps', [0, 1, 2].map((v) => [v, String(v)]))];
      const loss = (l) => opt('loss', l.map((k) => [k, LS.LNAME[k]]), true);
      const F = {
        grow: () => [opt('f', LS.FORMS.map((k) => [k, X[k]]), true), line('w'), line('a'), line('c'), line('d')].concat(s.f === 'quad2' ? [] : [line('h')], hy()),
        reg: () => [loss(LS.REG), line('x', 'x', 'pts'), line('y', 'y', 'pts'), line('w', 'w', ''), line('b')].concat(s.loss === 'huber' ? [line('kappa')] : s.loss === 'quantile' ? [line('tau')] : [], hy()),
        bin: () => [loss(LS.BIN), line('x', 'x', 'xv'), line('w', 'wv'), line('b'), line('y', 'y1')].concat(s.loss === 'wbce' ? [line('omega')] : s.loss === 'focal' ? [line('alpha'), line('gamma')] : s.loss === 'smooth' ? [line('eps')] : [], hy()),
        versus: () => [line('z'), line('y', 'y1'), line('eta')],
        multi: () => [line('x', 'x', 'xv'), area('rows', 4), line('y', 'yc'), line('eps', 'epm'), line('omega', 'oms'), ...hy()],
        dist: () => [area('dist', 4)],
        dice: () => [line('x', 'px'), line('y', 'py'), line('w', 'w', ''), line('b'), line('eps', 'epd', ''), ...hy()],
        triplet: () => [area('vecs', 3), line('m'), ...hy()],
      }[st.kind]();
      const KN = KIND[LG[ix(lang)]];
      const kind = H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, X.kind), select(LS.KINDS.map((k) => [k, KN[k]]), st.kind, (v) => { st.kind = v; msg.replaceChildren(); msg.className = 'nn-custom-msg'; keep(); render(); }, X.kind));
      const put = (d) => { st.d[st.kind] = d; msg.replaceChildren(); msg.className = 'nn-custom-msg'; keep(); render(); };
      const ready = H('div', { class: 'nn-custom-btns' }, H('span', { class: 'tr-label' }, X.ready), presetsOf(st.kind, lang).map((p, i) => MC.ui.button(p.title, { small: true, onclick: () => put(preset(i)) })));
      const rand = MC.ui.button(X.random, { small: true, icon: 'reset', onclick: () => { const r = randomGood(st.kind, lang); if (!r) say('bad', X.noRand); else put(r); } });
      const add = MC.ui.button(X.add, { kind: 'primary', icon: 'plus', onclick: submit });
      body.replaceChildren(...[kind, H('p', { class: 'tr-note-small' }, KDESC[LG[ix(lang)]][st.kind].includes('$') ? MC.fig.rich(KDESC[LG[ix(lang)]][st.kind]) : KDESC[LG[ix(lang)]][st.kind]), ready, H('p', { class: 'tr-note-small' }, X.format), H('div', { class: 'tk-cfs em-cfs' }, F), H('div', { class: 'nn-custom-btns' }, rand, add), msg].filter(Boolean));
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
  MC.lossCustom = { panel, STR: S3, read, write, problemOf, presetsOf, randomSpec, randomGood };

  const UI = {};
  LG.forEach((l) => { const X = S3[l]; UI[l] = { wishesPh: X.wishesPh, wishChips: X.chips, backupBad: X.backupBad, pr: { docTitle: X.docTitle, memo: X.memo, space: X.space } }; });
  MC.trainerConf = {
    core: MC.lossTrainer._pure, views: MC.lossViews, store: 'loss-trainer', host: 'ls', lessons: ['8.1', '8.3'], file: 'loss-', ui: UI,
    cardExtra: (p, ctx) => {
      const parts = [
        MC.loss3D && MC.loss3D.mount(p, ctx),
        MC.lossLab && MC.lossLab.cardLink(p, ctx),
        MC.nnWalkP && MC.nnWalkP.mount(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.lossViews })),
        MC.nnWbw && LS.trainable(p.kind) && MC.nnWbw.mount(p, ctx),
        MC.lossDep && MC.lossDep.mount(p, ctx),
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
