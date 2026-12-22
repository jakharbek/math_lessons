/* =====================================================================================
 * Тренажёр «Трансформер» — «Свой блок» (MC.transformerCustom) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js; здесь — ядро MC.transformerTrainer._pure, рисунок MC.transformerViews, ключ
 * хранения mc:transformer-trainer[:язык], разделы #tf-order и #tf-solve, блоки под шагами задачи (3D-модель, ссылка на
 * лабораторию, разбор по шагам, полная расшифровка, «Что по чему») и «Свой блок» под заказом.
 *
 * «Свой блок»: длина, ширина, головы, d_k, позиции, маска или память, W^O, остаточные связи, нормализация и её место, FFN,
 * чтение ответа, выход, η, шаги. Готовые устройства ARCH (одна голова, кодировщик 2017, GPT, LLaMA, перекрёстное) и готовое
 * внимание ATT (поровну, ищет похожих, ищет непохожих); числа — вручную или «Случайные числа». «Добавить задачу» проверяет
 * блок так же, как задачу от ИИ (validate).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const A = MC.nnArch.transformer;
  const { HN, tr3, L3 } = A;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const STR = tr3({
    title: ['Свой блок', 'Your own block', 'O‘z blokingiz'], sub: ['Соберите трансформер и токены сами — тренажёр сделает из них задачу со всеми шагами и полной расшифровкой.', 'Build a transformer and the tokens yourself — the trainer turns them into a problem with all the steps and the full decoding.', 'Transformer va tokenlarni o‘zingiz tuzing — trenajyor ulardan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.'],
    ready: ['Готовое устройство:', 'A ready structure:', 'Tayyor tuzilish:'],
    archs: { min: ['одна голова', 'one head', 'bitta bosh'], enc: ['кодировщик 2017', 'the 2017 encoder', '2017-yil kodlovchisi'], gpt: ['GPT', 'GPT', 'GPT'], llama: ['LLaMA', 'LLaMA', 'LLaMA'], cross: ['перекрёстное внимание', 'cross-attention', 'kesishgan diqqat'] },
    f: {
      T: ['Токенов $T$', 'Tokens $T$', 'Tokenlar $T$'], d: ['Ширина $d$', 'Width $d$', 'Kenglik $d$'], nH: ['Голов', 'Heads', 'Boshlar'], dk: ['Размер $d_k$', 'Size $d_k$', '$d_k$ o‘lchami'], see: ['На кого смотрят', 'Whom they look at', 'Kimga qarashadi'], S: ['Токенов памяти', 'Memory tokens', 'Xotira tokenlari'], pos: ['Позиции', 'Positions', 'Pozitsiyalar'],
      mix: ['Матрица $W^{O}$', 'Matrix $W^{O}$', '$W^{O}$ matritsa'], res: ['Остаточные связи', 'Residual connections', 'Qoldiq bog‘lanishlar'], norm: ['Нормализация', 'Normalization', 'Normallash'], place: ['Её место', 'Its place', 'Uning o‘rni'], act: ['FFN', 'FFN', 'FFN'], nf: ['Нейронов FFN', 'FFN neurons', 'FFN neyronlari'],
      read: ['Ответ', 'The answer', 'Javob'], out: ['Выход и потери', 'Output and loss', 'Chiqish va yo‘qotish'], nO: ['Чисел в ответе', 'Numbers in the answer', 'Javobdagi sonlar'], eta: ['Темп обучения η', 'Learning rate η', 'O‘rganish tezligi η'], steps: ['Шагов обучения', 'Training steps', 'O‘qitish qadamlari'],
    },
    o: {
      see: { all: ['на всех', 'at everyone', 'hammaga'], causal: ['на себя и прошлое (маска)', 'at itself and the past (mask)', 'o‘ziga va o‘tmishga (niqob)'], mem: ['на память (перекрёстное)', 'at the memory (cross)', 'xotiraga (kesishgan)'] },
      pos: { none: ['нет', 'none', 'yo‘q'], sin: ['синусы и косинусы', 'sines and cosines', 'sinus va kosinuslar'], own: ['свои числа', 'my own numbers', 'o‘z sonlarim'] },
      yn: { yes: ['есть', 'yes', 'bor'], no: ['нет', 'no', 'yo‘q'] }, norm: { none: ['нет', 'none', 'yo‘q'], ln: ['LayerNorm', 'LayerNorm', 'LayerNorm'], rms: ['RMSNorm', 'RMSNorm', 'RMSNorm'] },
      place: { post: ['после суммы (2017)', 'after the sum (2017)', 'yig‘indidan keyin (2017)'], pre: ['перед подслоем (GPT-2, LLaMA)', 'before the sublayer (GPT-2, LLaMA)', 'qatlamcha oldidan (GPT-2, LLaMA)'] },
      act: { none: ['нет', 'none', 'yo‘q'], relu: ['ReLU', 'ReLU', 'ReLU'], gelu: ['GELU', 'GELU', 'GELU'], silu: ['SiLU', 'SiLU', 'SiLU'] },
      read: { last: ['с последней позиции', 'from the last position', 'oxirgi pozitsiyadan'], all: ['у каждой позиции', 'at every position', 'har pozitsiyada'], mean: ['со среднего', 'from the mean', 'o‘rtachadan'] },
      out: { id: ['линейный, ½Σ(ŷ − y)²', 'linear, ½Σ(ŷ − y)²', 'chiziqli, ½Σ(ŷ − y)²'], sig: ['сигмоида, перекрёстная энтропия', 'sigmoid, cross-entropy', 'sigmoida, kross-entropiya'], softmax: ['softmax, перекрёстная энтропия', 'softmax, cross-entropy', 'softmax, kross-entropiya'] },
    },
    att: ['Готовое внимание:', 'Ready attention:', 'Tayyor diqqat:'], atts: { equal: ['поровну (все запросы 0)', 'equal shares (query matrix 0)', 'teng (so‘rov matritsasi 0)'], same: ['ищет похожих', 'looks for similar', 'o‘xshashini izlaydi'], other: ['ищет непохожих', 'looks for different', 'o‘xshamaganini izlaydi'] },
    m: { x: ['Токены X, строка — токен', 'Tokens X, a row is a token', 'Tokenlar X, satr — token'], pos: ['Позиции P', 'Positions P', 'Pozitsiyalar P'], mem: ['Память C', 'Memory C', 'Xotira C'], Q: ['Запросы', 'Queries', 'So‘rovlar'], K: ['Ключи', 'Keys', 'Kalitlar'], V: ['Значения', 'Values', 'Qiymatlar'], O: ['Смешивание голов', 'Mixing the heads', 'Boshlarni aralashtirish'], W1: ['FFN, слой 1', 'FFN, layer 1', 'FFN, 1-qatlam'], b1: ['сдвиг 1', 'bias 1', 'siljish 1'], W2: ['FFN, слой 2', 'FFN, layer 2', 'FFN, 2-qatlam'], b2: ['сдвиг 2', 'bias 2', 'siljish 2'], U: ['Выход', 'Output', 'Chiqish'], bU: ['сдвиг выхода', 'output bias', 'chiqish siljishi'], y: ['Правильные ответы y', 'Correct answers y', 'To‘g‘ri javoblar y'] },
    shape: ['Устройство', 'Structure', 'Tuzilish'], par: [(n, m) => 'параметров: ' + n + ' из ' + m, (n, m) => 'parameters: ' + n + ' of ' + m, (n, m) => 'parametrlar: ' + m + ' tadan ' + n], nums: ['Числа задачи', 'The numbers', 'Masala sonlari'],
    random: ['Случайные числа', 'Random numbers', 'Tasodifiy sonlar'], add: ['Добавить задачу', 'Add the problem', 'Masalani qo‘shish'], added: ['Задача добавлена в список.', 'The problem is added to the list.', 'Masala ro‘yxatga qo‘shildi.'], bad: ['Блок не подходит:', 'The block does not fit:', 'Blok mos emas:'], badNum: [(s) => 'не число: «' + s + '»', (s) => 'not a number: “' + s + '”', (s) => 'son emas: «' + s + '»'],
    noRand: ['Не получилось подобрать числа — попробуйте ещё раз или уменьшите блок.', 'No suitable numbers were found — try again or make the block smaller.', 'Sonlar topilmadi — yana urinib ko‘ring yoki blokni kichraytiring.'],
    e: {
      par: [(n, m) => 'параметров ' + n + ', а можно не больше ' + m, (n, m) => n + ' parameters, but at most ' + m + ' are allowed', (n, m) => 'parametrlar ' + n + ' ta, ko‘pi bilan ' + m + ' ta mumkin'], fields: [(n, m) => 'чисел в запросах, ключах и значениях головы ' + n + ', а можно не больше ' + m + ': уменьшите $T$ или $d_k$', (n, m) => n + ' numbers in the queries, keys and values of a head, but at most ' + m + ' are allowed: reduce $T$ or $d_k$', (n, m) => 'bosh so‘rov, kalit va qiymatlarida ' + n + ' ta son, ko‘pi bilan ' + m + ' ta mumkin: $T$ yoki $d_k$ ni kamaytiring'],
      wide: [(n, m) => 'головы рядом дают ширину ' + n + ', а можно не больше ' + m + ': включите $W^{O}$', (n, m) => 'the heads side by side give the width ' + n + ', but at most ' + m + ' is allowed: turn on $W^{O}$', (n, m) => 'boshlar yonma-yon ' + n + ' kenglik beradi, ko‘pi bilan ' + m + ' mumkin: $W^{O}$ ni yoqing'],
      res: ['остаточная связь складывает вход с выходом внимания: ширины должны совпасть — включите $W^{O}$', 'a residual connection adds the input to the attention output: the widths must be equal — turn on $W^{O}$', 'qoldiq bog‘lanish kirishni diqqat chiqishiga qo‘shadi: kengliklar teng bo‘lishi kerak — $W^{O}$ ni yoqing'],
      norm: [(k) => 'нормализации нужна ширина хотя бы ' + k + ': из меньшего числа чисел получаются всегда одни и те же значения', (k) => 'the normalization needs a width of at least ' + k + ': with fewer numbers the result is always the same', (k) => 'normallashga kamida ' + k + ' kenglik kerak: undan kam sonda natija doim bir xil'],
      hot: ['при softmax в каждой строке y — одна $1$, остальные $0$, а чисел в ответе хотя бы два', 'with softmax every row of y has one $1$ and the rest $0$, and there are at least two numbers in the answer', 'softmaxda y ning har satrida bitta $1$, qolganlari $0$, javobda esa kamida ikki son'], prob: ['при сигмоиде y — от $0$ до $1$', 'with a sigmoid y is from $0$ to $1$', 'sigmoidada y — $0$ dan $1$ gacha'],
    },
    name: [(s) => 'Свой блок ' + s, (s) => 'Your block ' + s, (s) => 'O‘z blokingiz ' + s], story: [(s) => 'Трансформер ' + s + '. Числа задали вы.', (s) => 'A transformer ' + s + '. You chose the numbers.', (s) => 'Transformer ' + s + '. Sonlarni siz tanladingiz.'], idea: ['Свой блок: те же шаги — внимание, остальной блок, ответ, потери, обратный проход, обновление и проверка.', 'Your own block: the same steps — attention, the rest of the block, the answer, the loss, the backward pass, update and check.', 'O‘z blokingiz: o‘sha qadamlar — diqqat, blokning qolgani, javob, yo‘qotish, teskari o‘tish, yangilash va tekshiruv.'],
  });
  const BASE = { T: 2, d: 2, nH: 1, dk: 1, see: 'all', S: 2, pos: 'none', mix: 'no', res: 'no', norm: 'none', place: 'post', act: 'none', nf: 2, read: 'last', out: 'id', nO: 1, eta: 0.1, steps: 1 };
  /** Готовые устройства. */
  const ARCH = {
    min: BASE,
    enc: Object.assign({}, BASE, { d: 3, pos: 'sin', mix: 'yes', res: 'yes', norm: 'ln', act: 'relu', read: 'mean', out: 'sig', eta: 0.1 }),
    gpt: Object.assign({}, BASE, { T: 3, nH: 2, see: 'causal', pos: 'own', mix: 'yes', res: 'yes', norm: 'rms', place: 'pre', act: 'gelu', out: 'softmax', nO: 2, eta: 0.2 }),
    llama: Object.assign({}, BASE, { see: 'causal', mix: 'yes', dk: 2, res: 'yes', norm: 'rms', place: 'pre', act: 'silu', read: 'all', out: 'softmax', nO: 2, eta: 0.1 }),
    cross: Object.assign({}, BASE, { T: 2, see: 'mem', S: 3, mix: 'yes', res: 'yes' }),
  };
  const DEF = BASE;
  /** Готовое внимание: матрицы запросов и ключей. */
  const eye = (r, c, k) => Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_x, j) => (i % c === j ? k : 0)));
  const ATT = { equal: (d, dk) => [eye(d, dk, 0), eye(d, dk, 1)], same: (d, dk) => [eye(d, dk, 1), eye(d, dk, 1)], other: (d, dk) => [eye(d, dk, 1), eye(d, dk, -1)] };
  const rnd = (v) => v[Math.floor(Math.random() * v.length)];
  const keepA = (a, n, f) => Array.from({ length: n }, (_, i) => (a && a[i] != null ? a[i] : f(i)));
  const keepM = (M, r, c, f) => keepA(M, r, () => []).map((row, i) => keepA(row, c, (j) => f(i, j)));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v | 0));
  /** Ширина после внимания: у W^O — ширина блока, без неё — головы рядом. */
  const widthOf = (s) => (s.mix === 'yes' ? s.d : s.nH * s.dk);
  /** Места под числа по размерам блока; прежние числа сохраняются. */
  function shape(s) {
    const L = A.LIM;
    s.T = clamp(s.T, L.T[0], L.T[1]);
    s.S = clamp(s.S, L.S[0], L.S[1]);
    s.d = clamp(s.d, 1, L.d);
    s.nH = clamp(s.nH, 1, L.heads);
    s.dk = clamp(s.dk, 1, L.dk);
    s.nf = clamp(s.nf, 1, L.f);
    s.nO = clamp(s.nO, s.out === 'softmax' ? 2 : 1, L.nO);
    const D = widthOf(s);
    const w = (i, j) => [1, -0.5, 0.5][(i + 2 * j) % 3];
    s.x = keepM(s.x, s.T, s.d, (t, j) => (t % s.d === j ? 1 : 0.5 * ((t + j) % 2)));
    s.own = keepM(s.own, s.T, s.d, (t, j) => [0, 0.1, 0.2][(t + j) % 3]);
    s.mem = keepM(s.mem, s.S, s.d, (t, j) => (t % s.d === j ? 1 : -0.5 * ((t + j) % 2)));
    s.heads = keepA(s.heads, s.nH, () => ({})).map((h, k) => ({ Q: keepM(h.Q, s.d, s.dk, (i, j) => w(i + k, j)), K: keepM(h.K, s.d, s.dk, (i, j) => w(i + 1, j + k)), V: keepM(h.V, s.d, s.dk, (i, j) => w(i, j + 1 + k)) }));
    s.O = keepM(s.O, s.nH * s.dk, s.d, (i, j) => (i % s.d === j ? 1 : 0.5));
    s.W1 = keepM(s.W1, D, s.nf, (i, j) => w(i, j));
    s.b1 = keepA(s.b1, s.nf, () => 0.1);
    s.W2 = keepM(s.W2, s.nf, D, (i, j) => w(j, i));
    s.b2 = keepA(s.b2, D, () => 0);
    s.U = keepM(s.U, D, s.nO, (i, j) => ((i + j) % 2 ? -0.5 : 1));
    s.bU = keepA(s.bU, s.nO, () => 0);
    s.y = keepM(s.y, s.read === 'all' ? s.T : 1, s.nO, (t, i) => (i === 0 ? 1 : 0));
    return s;
  }
  const r4 = (M) => M.map((r) => r.map((v) => Math.round(v * 1e4) / 1e4));
  const specOf = (s) => JSON.parse(JSON.stringify({
    x: s.x, pos: s.pos === 'sin' ? r4(A.sinPos(s.T, s.d)) : s.pos === 'own' ? s.own : null, mem: s.see === 'mem' ? s.mem : null, mask: s.see === 'causal' ? 'causal' : 'none',
    heads: s.heads, O: s.mix === 'yes' ? s.O : null, res: s.res === 'yes', norm: s.norm, place: s.place, ffn: s.act === 'none' ? null : { W1: s.W1, b1: s.b1, W2: s.W2, b2: s.b2, act: s.act },
    U: s.U, bU: s.bU, out: s.out, loss: { id: 'mse', sig: 'bce', softmax: 'ce' }[s.out], read: s.read, y: s.y, eta: s.eta, steps: s.steps,
  }));
  function randomize(s) {
    const M = (r, c, v) => Array.from({ length: r }, () => Array.from({ length: c }, () => rnd(v)));
    const w = [-1, -0.5, 0, 0.5, 1];
    const D = widthOf(s);
    s.x = M(s.T, s.d, [-1, 0, 0.5, 1, 1.5]);
    s.own = M(s.T, s.d, [0, 0.1, 0.2, -0.1]);
    s.mem = M(s.S, s.d, [-1, 0, 0.5, 1]);
    s.heads = s.heads.map(() => ({ Q: M(s.d, s.dk, w), K: M(s.d, s.dk, w), V: M(s.d, s.dk, w) }));
    s.O = M(s.nH * s.dk, s.d, [-0.5, 0.5, 1]);
    s.W1 = M(D, s.nf, w);
    s.b1 = M(1, s.nf, [0, 0.1, 0.2])[0];
    s.W2 = M(s.nf, D, w);
    s.b2 = M(1, D, [0, 0, 0.1])[0];
    s.U = M(D, s.nO, [-1, -0.5, 0.5, 1]);
    s.bU = M(1, s.nO, [0, 0, 0.1])[0];
    s.y = s.y.map(() => {
      const k = Math.floor(Math.random() * s.nO);
      return Array.from({ length: s.nO }, (_, i) => (s.out === 'softmax' ? (i === k ? 1 : 0) : s.out === 'sig' ? rnd([0, 1]) : rnd([-1, 0.5, 1, 2])));
    });
    return s;
  }
  const problemOf = (s, lang) => {
    const S = STR[L3(lang)];
    const spec = specOf(s);
    const short = A.archShort(spec);
    return MC.transformerTrainer._pure.validate({ kind: 'transformer', level: 2, title: S.name(short), story: S.story(short), idea: S.idea, transformer: spec }, lang, { source: 'custom' });
  };
  /** Случайные числа, которые проходят проверку тренажёра (до 120 попыток); не вышло — прежние числа. */
  function randomGood(s, lang) {
    if (problems(s, STR[L3(lang)], true).length) return false;
    const was = JSON.stringify(s);
    for (let k = 0; k < 120; k++) if (problemOf(randomize(s), lang || 'ru').ok) return true;
    Object.assign(s, JSON.parse(was));
    return false;
  }
  /** Что не так с настройками — на языке ученика; onlyShape — без проверки ответов. */
  function problems(s, S, onlyShape) {
    const e = [];
    const L = A.LIM;
    const D = widthOf(s);
    const d = A.dims(specOf(s));
    if (d.nPar > L.par) e.push(S.e.par(d.nPar, L.par));
    const nf = (d.rows.length + 2 * d.keys.length) * d.dk;
    if (nf > L.fields) e.push(S.e.fields(nf, L.fields));
    if (D > L.d) e.push(S.e.wide(D, L.d));
    else if (s.res === 'yes' && D !== s.d) e.push(S.e.res);
    const need = s.norm === 'ln' ? 3 : s.norm === 'rms' ? 2 : 1;
    if (Math.min(s.d, D) < need) e.push(S.e.norm(need));
    if (onlyShape) return e;
    if (s.out === 'softmax' && (s.nO < 2 || !s.y.every((r) => r.every((v) => v === 0 || v === 1) && r.reduce((a, v) => a + v, 0) === 1))) e.push(S.e.hot);
    if (s.out === 'sig' && !s.y.every((r) => r.every((v) => v >= 0 && v <= 1))) e.push(S.e.prob);
    return e;
  }

  const parseNum = (t) => {
    const x = String(t).trim().replace(/\s+/g, '').replace(',', '.').replace('−', '-');
    const v = Number(x);
    return x && Number.isFinite(v) ? v : NaN;
  };
  const showNum = (v, lang) => (lang === 'en' ? String(v) : String(v).replace('.', ',')).replace('-', '−');

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const S = STR[L3(lang)];
    const s = shape(Object.assign(JSON.parse(JSON.stringify(DEF)), MC.storage.get('transformer-custom', null) || {}));
    const el = H('details', { class: 'nn-custom tr-card cn-custom tf-custom' });
    const body = H('div', { class: 'nn-custom-in' });
    el.append(H('summary', { class: 'nn-custom-sum' }, H('b', null, S.title), H('span', { class: 'tr-note-small' }, ' — ' + S.sub)), body);
    const msg = H('div', { class: 'nn-custom-msg', 'aria-live': 'polite' });
    const keep = () => MC.storage.set('transformer-custom', s);
    const say = (cls, ...ch) => { msg.className = 'nn-custom-msg tr-msg ' + cls; msg.replaceChildren(...ch); };
    const plain = (t) => t.replace(/\$/g, '');
    const sel = (opts, cur, on, label) => {
      const e = H('select', { class: 'nn-select', 'aria-label': plain(label) }, opts.map(([v, t]) => H('option', { value: String(v), selected: String(v) === String(cur) ? '' : null }, t)));
      e.addEventListener('change', () => on(e.value));
      return e;
    };
    const cell = (get, set, label) => {
      const i = H('input', { class: 'nn-num', inputmode: 'decimal', value: showNum(get(), lang), 'aria-label': plain(label), size: '5' });
      i.addEventListener('input', () => {
        const v = parseNum(i.value);
        i.classList.toggle('bad', !Number.isFinite(v));
        if (Number.isFinite(v)) { set(v); keep(); }
      });
      return i;
    };
    const field = (k, ctl) => H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, MC.fig.rich(S.f[k])), ctl);
    const nums = (a, b) => J(b - a + 1).map((k) => [a + k - 1, String(a + k - 1)]);
    const redo = () => { shape(s); keep(); render(); };
    function render() {
      const L = A.LIM;
      const pick = (k, opts, num) => field(k, sel(opts, s[k], (v) => {
        s[k] = num ? +v : v;
        if (k === 'out') { s.y = null; if (v === 'softmax') s.nO = Math.max(2, s.nO); }
        if (k === 'nO' && s.out === 'softmax') s.y = null;
        redo();
      }, S.f[k]));
      const O = (k, m) => pick(k, Object.entries(S.o[m || k]));
      const N = (k, a, b) => pick(k, nums(a, b), true);
      const ready = H('div', { class: 'nn-custom-btns' }, H('span', { class: 'tr-label' }, S.ready), Object.entries(S.archs).map(([k, t]) => {
        const b = MC.ui.button(t, { small: true });
        b.addEventListener('click', () => {
          Object.keys(s).forEach((q) => delete s[q]);
          Object.assign(s, JSON.parse(JSON.stringify(ARCH[k])));
          shape(s);
          randomGood(s, lang);
          msg.replaceChildren();
          keep();
          render();
        });
        return b;
      }));
      const arch = H('div', { class: 'cn-arch' }, N('T', ...L.T), N('d', 1, L.d), N('nH', 1, L.heads), N('dk', 1, L.dk), O('see'), s.see === 'mem' ? N('S', ...L.S) : null, O('pos'), O('mix', 'yn'), O('res', 'yn'), O('norm'), s.norm === 'none' ? null : O('place'), O('act'), s.act === 'none' ? null : N('nf', 1, L.f), O('read'), O('out'), N('nO', s.out === 'softmax' ? 2 : 1, L.nO),
        field('eta', cell(() => s.eta, (v) => { s.eta = v; }, S.f.eta)), N('steps', 0, 2));
      const n = A.dims(specOf(s)).nPar;
      const info = H('div', { class: 'cn-shape tr-note-small' }, H('span', null, S.shape + ': ' + A.archShort(specOf(s))), H('span', { class: n > L.par ? 'bad' : '' }, S.par(n, L.par)));
      const plain = (t) => t.replace(/[$^]/g, '');
      const grid = (M, label) => H('div', { class: 'nn-grid', role: 'group', 'aria-label': plain(label) }, H('span', { class: 'tr-label' }, MC.fig.rich(label)),
        H('div', { class: 'nn-mat', style: 'grid-template-columns: repeat(' + M[0].length + ', auto)' }, M.flatMap((row, i) => row.map((_, j) => cell(() => M[i][j], (v) => { M[i][j] = v; }, plain(label) + ' ' + (i + 1) + ',' + (j + 1))))));
      const vec = (v, label) => H('div', { class: 'nn-grid', role: 'group', 'aria-label': plain(label) }, H('span', { class: 'tr-label' }, MC.fig.rich(label)),
        H('div', { class: 'nn-mat', style: 'grid-template-columns: repeat(' + v.length + ', auto)' }, v.map((_, i) => cell(() => v[i], (x) => { v[i] = x; }, plain(label) + ' ' + (i + 1)))));
      const m = S.m;
      const box = H('div', { class: 'nn-nums' }, grid(s.x, m.x), s.pos === 'own' ? grid(s.own, m.pos) : null, s.see === 'mem' ? grid(s.mem, m.mem) : null,
        s.heads.map((h, k) => ['Q', 'K', 'V'].map((q) => grid(h[q], m[q] + ' $W^' + q + '$' + (s.nH > 1 ? ' · ' + HN[k] : '')))),
        s.mix === 'yes' ? grid(s.O, m.O + ' $W^O$') : null, s.act === 'none' ? null : [grid(s.W1, m.W1), vec(s.b1, m.b1), grid(s.W2, m.W2), vec(s.b2, m.b2)], grid(s.U, m.U), vec(s.bU, m.bU), grid(s.y, m.y));
      const att = sel([['', S.att]].concat(Object.entries(S.atts)), '', (v) => {
        if (!v) return;
        s.heads.forEach((h) => { [h.Q, h.K] = ATT[v](s.d, s.dk); });
        keep();
        render();
      }, S.att);
      const rand = MC.ui.button(S.random, { small: true, icon: 'reset' });
      rand.addEventListener('click', () => {
        const ok = randomGood(s, lang);
        const errs = ok ? [] : problems(s, S, true);
        keep();
        render();
        if (ok) msg.replaceChildren();
        else if (errs.length) fail(errs);
        else say('bad', S.noRand);
      });
      const add = MC.ui.button(S.add, { primary: true, icon: 'plus' });
      add.addEventListener('click', submit);
      body.replaceChildren(ready, arch, info, H('h4', { class: 'nn-custom-h' }, S.nums), box, H('div', { class: 'nn-custom-btns' }, att, rand, add), msg);
    }
    const fail = (errs) => say('bad', H('b', null, S.bad), H('ul', null, errs.map((e) => H('li', null, MC.fig.rich(e)))));
    function submit() {
      const errs = problems(s, S);
      body.querySelectorAll('input.nn-num.bad').forEach((i) => errs.push(S.badNum(i.value)));
      const r = errs.length ? null : problemOf(s, lang);
      if (r && !r.ok) errs.push(...r.errors);
      if (errs.length) return fail(errs);
      say('ok', H('span', null, S.added));
      return ctx.add([r.problem]);
    }
    el.addEventListener('toggle', () => { if (el.open && !body.childNodes.length) render(); });
    return el;
  }
  MC.transformerCustom = { panel, STR, ARCH, ATT, DEF, shape, specOf, randomize, randomGood, problems, problemOf };

  // ---- настройка общего интерфейса тренажёра (trainers/backprop/app.js) ----
  const R = String.raw;
  const UI = tr3({
    wishesPh: ['Например: три токена, причинная маска, две головы, нормализация перед подслоем, FFN с GELU, softmax на два слова…', 'For example: three tokens, a causal mask, two heads, normalization before the sublayer, an FFN with GELU, softmax over two words…', 'Masalan: uchta token, sababiy niqob, ikki bosh, qatlamcha oldidan normallash, GELU li FFN, ikki so‘zga softmax…'],
    wishChips: [['причинная маска', 'две головы', 'позиции меняют внимание', 'перекрёстное внимание', 'softmax: следующее слово', 'LayerNorm и FFN'], ['a causal mask', 'two heads', 'positions change attention', 'cross-attention', 'softmax: the next word', 'LayerNorm and an FFN'], ['sababiy niqob', 'ikki bosh', 'pozitsiyalar diqqatni o‘zgartiradi', 'kesishgan diqqat', 'softmax: keyingi so‘z', 'LayerNorm va FFN']],
    backupBad: ['Это не файл тренажёра трансформера.', 'This is not a transformer practice file.', 'Bu transformer mashqining fayli emas.'],
    pr: {
      docTitle: ['Тренажёр «Трансформер»', 'Practice “Transformer”', '«Transformer» mashqi'],
      memo: [
        [R`Внимание: $Q = XW^{Q}$, $K = XW^{K}$, $V = XW^{V}$; оценки $S = QK^{\mathsf T}/\sqrt{d_k}$, веса $\alpha = \operatorname{softmax}(S)$ по строке, выход $H = \alpha V$. Маска ставит $-\infty$ у закрытых позиций.`,
          R`Блок: головы рядом и $W^{O}$, остаточная связь $R = X + M$, нормализация строки, $\operatorname{FFN}(r) = \varphi(rW^{1} + b^{1})W^{2} + b^{2}$ и ещё одна остаточная связь.`,
          R`Обратный проход: $\delta^{\circ} = \hat y - y$; сумма раздаёт градиент без изменений; через softmax — $\partial L/\partial s_{ij} = \alpha_{ij}(g_{ij} - \overline g_i)$, где $g_{ij} = \partial L/\partial\alpha_{ij}$, $\overline g_i = \sum_j\alpha_{ij}g_{ij}$.`,
          R`Матрицы одни на все позиции, поэтому их градиенты — суммы по позициям: $\partial L/\partial W^{Q} = X^{\mathsf T}\,\partial L/\partial Q$. Обновление: $\theta + (-\eta\,\partial L/\partial\theta)$.`],
        [R`Attention: $Q = XW^{Q}$, $K = XW^{K}$, $V = XW^{V}$; the scores $S = QK^{\mathsf T}/\sqrt{d_k}$, the weights $\alpha = \operatorname{softmax}(S)$ over a row, the output $H = \alpha V$. The mask puts $-\infty$ at the closed positions.`,
          R`The block: the heads side by side and $W^{O}$, the residual connection $R = X + M$, normalization of a row, $\operatorname{FFN}(r) = \varphi(rW^{1} + b^{1})W^{2} + b^{2}$ and one more residual connection.`,
          R`The backward pass: $\delta^{\circ} = \hat y - y$; a sum hands the gradient on unchanged; through softmax — $\partial L/\partial s_{ij} = \alpha_{ij}(g_{ij} - \overline g_i)$ with $g_{ij} = \partial L/\partial\alpha_{ij}$, $\overline g_i = \sum_j\alpha_{ij}g_{ij}$.`,
          R`The matrices are the same for all positions, so their gradients are sums over the positions: $\partial L/\partial W^{Q} = X^{\mathsf T}\,\partial L/\partial Q$. Update: $\theta + (-\eta\,\partial L/\partial\theta)$.`],
        [R`Diqqat: $Q = XW^{Q}$, $K = XW^{K}$, $V = XW^{V}$; baholar $S = QK^{\mathsf T}/\sqrt{d_k}$, vaznlar $\alpha = \operatorname{softmax}(S)$ satr bo‘yicha, chiqish $H = \alpha V$. Niqob yopiq pozitsiyalarga $-\infty$ qo‘yadi.`,
          R`Blok: boshlar yonma-yon va $W^{O}$, qoldiq bog‘lanish $R = X + M$, satrni normallash, $\operatorname{FFN}(r) = \varphi(rW^{1} + b^{1})W^{2} + b^{2}$ va yana bitta qoldiq bog‘lanish.`,
          R`Teskari o‘tish: $\delta^{\circ} = \hat y - y$; yig‘indi gradiyentni o‘zgarishsiz uzatadi; softmax orqali — $\partial L/\partial s_{ij} = \alpha_{ij}(g_{ij} - \overline g_i)$, bu yerda $g_{ij} = \partial L/\partial\alpha_{ij}$, $\overline g_i = \sum_j\alpha_{ij}g_{ij}$.`,
          R`Matritsalar barcha pozitsiyalarga bitta, shuning uchun gradiyentlari — pozitsiyalar bo‘yicha yig‘indilar: $\partial L/\partial W^{Q} = X^{\mathsf T}\,\partial L/\partial Q$. Yangilash: $\theta + (-\eta\,\partial L/\partial\theta)$.`],
      ],
    },
  });
  MC.trainerConf = {
    core: MC.transformerTrainer._pure,
    views: MC.transformerViews,
    store: 'transformer-trainer',
    host: 'tf',
    lessons: ['8.1', '8.3'],
    file: 'transformer-',
    ui: UI,
    // под шагами: 3D-модель, ссылка на лабораторию, разбор по шагам, полная расшифровка, «Что по чему»
    cardExtra: (p, ctx) => {
      const parts = [
        MC.transformer3D && MC.transformer3D.mount(p, ctx),
        MC.transformerLab && MC.transformerLab.cardLink(p, ctx),
        MC.nnWalkP && MC.nnWalkP.mount(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.transformerViews })),
        MC.nnWbw && MC.nnWbw.mount(p, ctx),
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
