/* =====================================================================================
 * Тренажёр «Свёрточная сеть» — рисунок сети (MC.cnnViews). Числа — из движка плагина (MC.nnArch.cnn.runOf);
 * показывает только то, что ученик уже нашёл: клетка шага, который ещё не решён, — «?».
 *
 *   netSvg(p, t, phase, o) — схема одной итерации (HTML, не SVG: сетки клеток лучше переносятся на узком экране):
 *                            вход X → ядра K и сдвиги b → карта Z → карта A → карта P → вектор h → W, c → ŷ → L.
 *                            Фазы: fw — значения, bw — градиенты (δ°, ∂L/∂W, ∂L/∂P, ∂L/∂A, δ, ∂L/∂K, ∂L/∂X),
 *                            up — новые параметры, re — прямой проход с новыми параметрами.
 *                            o.known(key) — решён ли шаг ленты; o.hl — что выделить (из листа расшифровки:
 *                            {stage, f, i, j}); o.sel / o.onSelect — выбранная клетка и щелчок по клетке.
 *                            Выбранная клетка подсвечивает всё, что с ней связано: окно входа под клеткой карты,
 *                            ядро, окна, которые накрывают пиксель, окно пулинга, место в векторе h, веса.
 *   mount(host, p, o)      — рисунок карточки задачи: фазы, итерация, «Окно свёртки» (окно ядра скользит по
 *                            входу: ⏮ ▶ ⏭), разбор выбранной клетки; update(key) — шаг решён, рисунок к его фазе.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const PHASES = ['fw', 'bw', 'up', 're'];
  const TXT = {
    ru: {
      kicker: 'Рисунок', title: 'Свёрточная сеть в числах', phase: { fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', re: 'Проверка' },
      phaseHint: {
        fw: 'Слева направо: вход, ядра, карты $Z$, $A$' + ', выпрямление в $\\mathbf h$, выходной слой и потери. Цвет клетки — знак и величина числа.',
        bw: 'Справа налево: в каждой клетке — производная потерь по ней. У ядра это сумма по всем окнам: одно ядро учится сразу на всей картинке.',
        up: 'Новые параметры: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$ — ядра, сдвиги, веса выходного слоя.',
        re: 'Тот же вход, новые параметры: прямой проход заново. Сравните потери с прежними.',
      },
      iter: 'Шаг обучения', iterN: (t) => 't = ' + t, unknown: '«?» — число шага, который вы ещё не решили.',
      pickHint: 'Щёлкните любую клетку — подсветится всё, что с ней связано, а ниже откроется разбор с формулой.',
      st: { x: 'Вход $X$', k: 'Ядра $K$, сдвиги $b$', z: 'Свёртка $Z$', a: 'Активация $A$', p: 'Пулинг $P$', h: 'Вектор $\\mathbf h$', w: 'Веса $W$, $c$', o: 'Выход', L: 'Потери' },
      stB: { x: '$\\partial L/\\partial X$', k: '$\\partial L/\\partial K$, $\\partial L/\\partial b$', z: '$\\delta = \\partial L/\\partial Z$', a: '$\\partial L/\\partial A$', p: '$\\partial L/\\partial P$', h: '$\\partial L/\\partial\\mathbf h$', w: '$\\partial L/\\partial W$, $\\partial L/\\partial c$', o: '$\\delta^{\\circ} = \\partial L/\\partial o$', L: '$L$' },
      stU: { k: 'Новые $K$, $b$', w: 'Новые $W$, $c$' },
      filt: (f) => 'фильтр ' + f, chan: (c) => 'канал ' + c, noGx: 'не спрашивается',
      win: 'Окно свёртки', winHint: 'Окно ядра проходит по входу клетка за клеткой: ← → — по одной, ▶ — само.', prev: 'Предыдущее окно', next: 'Следующее окно', play: 'Пустить окно', pause: 'Пауза',
      close: 'Закрыть разбор', ask: 'Спросить наставника',
      askText: (what) => 'Объясни подробно клетку свёрточной сети «' + what + '»: откуда это число, с чем оно связано и как влияет на обучение.',
      hidden: 'число откроется, когда вы решите этот шаг',
      ins: {
        x: (c) => 'Пиксель входа' + c, k: (f) => 'Элемент ядра' + f, b: (f) => 'Сдвиг' + f, z: (f) => 'Клетка карты $Z$' + f, a: (f) => 'Клетка карты $A$' + f, p: (f) => 'Клетка карты $P$' + f,
        h: 'Элемент вектора $\\mathbf h$', w: 'Вес выходного слоя', c: 'Сдвиг выходного слоя', o: 'Выход сети', L: 'Потери',
        covers: (n) => 'Его накрывают ' + n + ' ' + (n === 1 ? 'окно' : n < 5 ? 'окна' : 'окон') + ' свёртки:',
        none: 'Ни одно окно свёртки его не накрывает (шаг пропускает этот пиксель) — на ответ он не влияет.',
        used: (n) => 'Этот элемент умножается на пиксель в каждом из ' + n + ' окон — поэтому его градиент — сумма ' + n + ' слагаемых:',
        window: 'Окно входа под ядром и сумма произведений:', act: 'Активация клетки:', pool: (k) => (k === 'max' ? 'Максимум окна 2×2 — победитель получает весь градиент:' : 'Среднее окна 2×2 — каждая клетка получает четверть градиента:'),
        flat: (src) => 'Место в выпрямленном векторе: ' + src, wsum: 'Градиент приходит из всех выходов через веса этого места:', grad: 'Градиент:', fwd: 'Прямой проход:', bwd: 'Обратный проход:',
        bias: 'Сдвиг прибавляется в каждой клетке карты — его градиент — сумма всей карты $\\delta$:', out: 'Взвешенная сумма вектора $\\mathbf h$:', winner: 'победитель окна', notWin: 'не максимум окна: градиент сюда не идёт',
      },
    },
    en: {
      kicker: 'Figure', title: 'The convolutional network in numbers', phase: { fw: 'Forward pass', bw: 'Backward pass', up: 'Update', re: 'Check' },
      phaseHint: {
        fw: 'Left to right: the input, the kernels, the maps $Z$, $A$, flattening into $\\mathbf h$, the output layer and the loss. The cell colour is the sign and size of the number.',
        bw: 'Right to left: every cell holds the derivative of the loss with respect to it. For a kernel it is a sum over all windows: one kernel learns from the whole picture at once.',
        up: 'New parameters: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$ — kernels, biases, output weights.',
        re: 'The same input, new parameters: a forward pass again. Compare the loss with the old one.',
      },
      iter: 'Training step', iterN: (t) => 't = ' + t, unknown: '“?” — a number of a step you have not solved yet.',
      pickHint: 'Click any cell — everything connected to it lights up, and a breakdown with the formula opens below.',
      st: { x: 'Input $X$', k: 'Kernels $K$, biases $b$', z: 'Convolution $Z$', a: 'Activation $A$', p: 'Pooling $P$', h: 'Vector $\\mathbf h$', w: 'Weights $W$, $c$', o: 'Output', L: 'Loss' },
      stB: { x: '$\\partial L/\\partial X$', k: '$\\partial L/\\partial K$, $\\partial L/\\partial b$', z: '$\\delta = \\partial L/\\partial Z$', a: '$\\partial L/\\partial A$', p: '$\\partial L/\\partial P$', h: '$\\partial L/\\partial\\mathbf h$', w: '$\\partial L/\\partial W$, $\\partial L/\\partial c$', o: '$\\delta^{\\circ} = \\partial L/\\partial o$', L: '$L$' },
      stU: { k: 'New $K$, $b$', w: 'New $W$, $c$' },
      filt: (f) => 'filter ' + f, chan: (c) => 'channel ' + c, noGx: 'not asked',
      win: 'Convolution window', winHint: 'The kernel window walks over the input cell by cell: ← → — one at a time, ▶ — by itself.', prev: 'Previous window', next: 'Next window', play: 'Run the window', pause: 'Pause',
      close: 'Close the breakdown', ask: 'Ask the tutor',
      askText: (what) => 'Explain in detail the cell of the convolutional network “' + what + '”: where this number comes from, what it is connected to and how it affects training.',
      hidden: 'the number opens when you solve this step',
      ins: {
        x: (c) => 'Input pixel' + c, k: (f) => 'Kernel element' + f, b: (f) => 'Bias' + f, z: (f) => 'A cell of the map $Z$' + f, a: (f) => 'A cell of the map $A$' + f, p: (f) => 'A cell of the map $P$' + f,
        h: 'An entry of the vector $\\mathbf h$', w: 'An output weight', c: 'An output bias', o: 'The network output', L: 'The loss',
        covers: (n) => 'It is covered by ' + n + ' convolution window' + (n === 1 ? '' : 's') + ':',
        none: 'No convolution window covers it (the stride skips this pixel) — it does not affect the answer.',
        used: (n) => 'This element multiplies a pixel in each of the ' + n + ' windows — that is why its gradient is a sum of ' + n + ' terms:',
        window: 'The input window under the kernel and the sum of products:', act: 'Activation of the cell:', pool: (k) => (k === 'max' ? 'The maximum of the 2×2 window — the winner gets the whole gradient:' : 'The mean of the 2×2 window — every cell gets a quarter of the gradient:'),
        flat: (src) => 'Its place in the flattened vector: ' + src, wsum: 'The gradient comes from all outputs through the weights of this place:', grad: 'Gradient:', fwd: 'Forward pass:', bwd: 'Backward pass:',
        bias: 'The bias is added in every cell of the map — its gradient is the sum of the whole map $\\delta$:', out: 'A weighted sum of the vector $\\mathbf h$:', winner: 'the winner of the window', notWin: 'not the maximum of the window: no gradient comes here',
      },
    },
    uz: {
      kicker: 'Rasm', title: 'Svyortkali tarmoq sonlarda', phase: { fw: 'To‘g‘ri o‘tish', bw: 'Teskari o‘tish', up: 'Yangilash', re: 'Tekshiruv' },
      phaseHint: {
        fw: 'Chapdan o‘ngga: kirish, yadrolar, $Z$, $A$ xaritalar, $\\mathbf h$ ga tekislash, chiqish qatlami va yo‘qotish. Katak rangi — sonning ishorasi va kattaligi.',
        bw: 'O‘ngdan chapga: har katakda — yo‘qotishning shu katak bo‘yicha hosilasi. Yadroda bu barcha oynalar bo‘yicha yig‘indi: bitta yadro butun rasmdan birdaniga o‘rganadi.',
        up: 'Yangi parametrlar: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$ — yadrolar, siljishlar, chiqish vaznlari.',
        re: 'Xuddi shu kirish, yangi parametrlar: qayta to‘g‘ri o‘tish. Yo‘qotishni avvalgisi bilan solishtiring.',
      },
      iter: 'O‘qitish qadami', iterN: (t) => 't = ' + t, unknown: '«?» — siz hali yechmagan qadam soni.',
      pickHint: 'Istalgan katakni bosing — u bilan bog‘liq hamma narsa yoritiladi, pastda formula bilan tahlil ochiladi.',
      st: { x: 'Kirish $X$', k: 'Yadrolar $K$, siljishlar $b$', z: 'Svyortka $Z$', a: 'Aktivatsiya $A$', p: 'Puling $P$', h: '$\\mathbf h$ vektor', w: 'Vaznlar $W$, $c$', o: 'Chiqish', L: 'Yo‘qotish' },
      stB: { x: '$\\partial L/\\partial X$', k: '$\\partial L/\\partial K$, $\\partial L/\\partial b$', z: '$\\delta = \\partial L/\\partial Z$', a: '$\\partial L/\\partial A$', p: '$\\partial L/\\partial P$', h: '$\\partial L/\\partial\\mathbf h$', w: '$\\partial L/\\partial W$, $\\partial L/\\partial c$', o: '$\\delta^{\\circ} = \\partial L/\\partial o$', L: '$L$' },
      stU: { k: 'Yangi $K$, $b$', w: 'Yangi $W$, $c$' },
      filt: (f) => f + '-filtr', chan: (c) => c + '-kanal', noGx: 'so‘ralmaydi',
      win: 'Svyortka oynasi', winHint: 'Yadro oynasi kirish bo‘ylab katakma-katak yuradi: ← → — bittadan, ▶ — o‘zi.', prev: 'Oldingi oyna', next: 'Keyingi oyna', play: 'Oynani yurgizish', pause: 'Pauza',
      close: 'Tahlilni yopish', ask: 'Ustozdan so‘rash',
      askText: (what) => 'Svyortkali tarmoqning «' + what + '» katagini batafsil tushuntir: bu son qayerdan, nima bilan bog‘liq va o‘qitishga qanday ta’sir qiladi.',
      hidden: 'son shu qadamni yechganingizda ochiladi',
      ins: {
        x: (c) => 'Kirish pikseli' + c, k: (f) => 'Yadro elementi' + f, b: (f) => 'Siljish' + f, z: (f) => '$Z$ xarita katagi' + f, a: (f) => '$A$ xarita katagi' + f, p: (f) => '$P$ xarita katagi' + f,
        h: '$\\mathbf h$ vektor elementi', w: 'Chiqish qatlami vazni', c: 'Chiqish qatlami siljishi', o: 'Tarmoq chiqishi', L: 'Yo‘qotish',
        covers: (n) => 'Uni ' + n + ' ta svyortka oynasi yopadi:',
        none: 'Hech bir svyortka oynasi uni yopmaydi (qadam bu pikselni o‘tkazib yuboradi) — javobga ta’sir qilmaydi.',
        used: (n) => 'Bu element ' + n + ' ta oynaning har birida pikselga ko‘paytiriladi — shuning uchun uning gradiyenti ' + n + ' ta qo‘shiluvchi yig‘indisi:',
        window: 'Yadro ostidagi kirish oynasi va ko‘paytmalar yig‘indisi:', act: 'Katak aktivatsiyasi:', pool: (k) => (k === 'max' ? '2×2 oyna maksimumi — g‘olib butun gradiyentni oladi:' : '2×2 oyna o‘rtachasi — har katak gradiyentning choragini oladi:'),
        flat: (src) => 'Tekislangan vektordagi o‘rni: ' + src, wsum: 'Gradiyent barcha chiqishlardan shu o‘rin vaznlari orqali keladi:', grad: 'Gradiyent:', fwd: 'To‘g‘ri o‘tish:', bwd: 'Teskari o‘tish:',
        bias: 'Siljish xaritaning har katagiga qo‘shiladi — uning gradiyenti butun $\\delta$ xarita yig‘indisi:', out: '$\\mathbf h$ vektorning vaznli yig‘indisi:', winner: 'oyna g‘olibi', notWin: 'oyna maksimumi emas: bu yerga gradiyent kelmaydi',
      },
    },
  };
  const TX = (lang) => TXT[lang] || TXT.ru;
  const A = () => MC.nnArch.cnn;
  const coreOf = () => (MC.cnnTrainer && MC.cnnTrainer._pure) || MC.bpTrainer._pure;

  /** Решён ли шаг: ключ не из ленты задачи (проверка вне условия, шаг другого режима) — виден. */
  function knownFn(p, mode, lang) {
    const G = coreOf();
    const st = G.stOf(p);
    const keys = new Set(G.plan(p, mode || 'guided', lang).map((s) => s.key));
    return (key) => !key || !keys.has(key) || !!st.ok[key];
  }
  /** Фаза и итерация рисунка по ключу шага ленты. */
  function phaseOfKey(key, U) {
    const m = /^([a-z]+)_(\d+)$/.exec(String(key || ''));
    if (!m) return null;
    const t = +m[2];
    if (m[1] === 'uf' || m[1] === 'uk') return { phase: 'up', t };
    if (['o', 'gf', 'bh', 'bp', 'bz', 'gk', 'gx'].includes(m[1])) return { phase: 'bw', t };
    if (t > 0 && t >= U) return { phase: 're', t: t - 1 };
    return { phase: 'fw', t };
  }

  const id = (...a) => a.join(':');
  /** Клетки, связанные с выбранной (q = {g, f, c, i, j, u, v, k}): множество id. */
  function related(p, q) {
    const s = p.cnn;
    const d = A().dims(s);
    const out = new Set();
    if (!q) return out;
    const R = (n) => Array.from({ length: n }, (_, k) => k);
    const add = (...a) => out.add(id(...a));
    const zCells = (f) => R(d.Ho).forEach((i) => R(d.Wo).forEach((j) => add('z', f, i, j)));
    const winX = (i, j) => R(d.C).forEach((c) => R(d.k).forEach((u) => R(d.k).forEach((v) => {
      const x = A().cell(d, i, j, u, v);
      if (x) add('x', c, x[0], x[1]);
    })));
    const poolsOf = (f, r, qq) => {
      if (!d.pool) return;
      R(d.Hp).forEach((i) => R(d.Wp).forEach((j) => {
        if (A().poolCells(d, i, j).some(([a, b]) => a === r && b === qq)) add('p', f, i, j);
      }));
    };
    const flatOf = (f, i, j) => add('h', A().flatIdx(d, f, i, j));
    switch (q.g) {
      case 'x':
        for (let f = 0; f < d.F; f++) R(d.Ho).forEach((i) => R(d.Wo).forEach((j) => R(d.k).forEach((u) => R(d.k).forEach((v) => {
          const x = A().cell(d, i, j, u, v);
          if (x && q.c != null && x[0] === q.i && x[1] === q.j) {
            add('z', f, i, j);
            add('k', f, q.c, u, v);
          }
        }))));
        break;
      case 'k':
        R(d.Ho).forEach((i) => R(d.Wo).forEach((j) => {
          const x = A().cell(d, i, j, q.u, q.v);
          if (x) add('x', q.c, x[0], x[1]);
        }));
        zCells(q.f);
        break;
      case 'b':
        zCells(q.f);
        break;
      case 'z':
        winX(q.i, q.j);
        R(d.C).forEach((c) => R(d.k).forEach((u) => R(d.k).forEach((v) => add('k', q.f, c, u, v))));
        add('b', q.f);
        add('a', q.f, q.i, q.j);
        break;
      case 'a':
        add('z', q.f, q.i, q.j);
        if (d.pool) poolsOf(q.f, q.i, q.j);
        else flatOf(q.f, q.i, q.j);
        break;
      case 'p':
        A().poolCells(d, q.i, q.j).forEach(([a, b]) => add('a', q.f, a, b));
        flatOf(q.f, q.i, q.j);
        break;
      case 'h': {
        const [f, i, j] = A().unflat(d, q.k);
        add(d.pool ? 'p' : 'a', f, i, j);
        R(d.nO).forEach((o) => add('w', o, q.k));
        break;
      }
      case 'w':
        add('h', q.k);
        add('o', q.i);
        break;
      case 'c':
      case 'o':
        R(d.flat).forEach((k) => {
          add('w', q.i, k);
          add('h', k);
        });
        add('c', q.i);
        add('o', q.i);
        add('L');
        break;
      case 'L':
        R(d.nO).forEach((o) => add('o', o));
        break;
      default:
    }
    return out;
  }
  /** Выделение из листа расшифровки ({stage, f, i, j}) → выбранная клетка (или только колонка). */
  function hlSel(hl) {
    if (!hl) return null;
    const g = hl.stage;
    if (g === 'z' || g === 'a' || g === 'p') return hl.i != null ? { g, f: hl.f || 0, i: hl.i, j: hl.j } : null;
    if (g === 'h' && hl.k != null) return { g, k: hl.k };
    return null;
  }

  /** Данные одной фазы: что показать в каждой колонке и каким шагом ленты оно открывается. */
  function frame(p, t, phase) {
    const s = p.cnn;
    const AA = A();
    const d = AA.dims(s);
    const tt = phase === 're' ? t + 1 : t;
    const it = AA.runOf(s, tt + 1);
    const r = it[tt];
    const nx = it[t + 1];
    const has = (k) => k;
    const F = { d, s, cols: {} };
    if (phase === 'fw' || phase === 're') {
      const kk = tt > 0 ? 'uk_' + (tt - 1) : null;
      const kw = tt > 0 ? 'uf_' + (tt - 1) : null;
      F.cols.x = { maps: s.x, key: null };
      F.cols.k = { K: r.net.K, b: r.net.b, key: kk };
      F.cols.z = { maps: r.fw.z, key: 'cv_' + tt };
      F.cols.a = { maps: r.fw.a, key: 'ac_' + tt };
      if (d.pool) F.cols.p = { maps: r.fw.P, key: 'pl_' + tt, arg: r.fw.arg };
      F.cols.h = { vec: r.fw.h, key: 'fl_' + tt, alt: d.pool ? 'pl_' + tt : 'ac_' + tt };
      F.cols.w = { W: r.net.W, c: r.net.c, key: kw };
      F.cols.o = { o: r.fw.o, yh: r.fw.yh, y: s.y, key: 'fc_' + tt, out: s.out };
      F.cols.L = { v: r.L, key: 'loss_' + tt };
    } else if (phase === 'bw') {
      const b = r.bw;
      F.cols.x = s.gx ? { maps: b.gX, key: 'gx_' + t } : { maps: s.x, key: null, plain: true };
      F.cols.k = { K: b.gK, b: b.gb, key: 'gk_' + t };
      F.cols.z = { maps: b.dz, key: 'bz_' + t };
      F.cols.a = { maps: b.ga, key: d.pool ? 'bp_' + t : 'bh_' + t };
      if (d.pool) F.cols.p = { maps: b.gP, key: 'bh_' + t, arg: r.fw.arg };
      F.cols.h = { vec: b.gh, key: 'bh_' + t };
      F.cols.w = { W: b.gW, c: b.gc, key: 'gf_' + t };
      F.cols.o = { o: b.dO, key: 'o_' + t, delta: true };
      F.cols.L = { v: r.L, key: 'loss_' + t };
    } else {
      F.cols.x = { maps: s.x, key: null, plain: true };
      F.cols.k = { K: nx.net.K, b: nx.net.b, key: 'uk_' + t };
      F.cols.w = { W: nx.net.W, c: nx.net.c, key: 'uf_' + t };
    }
    F.r = r;
    F.tt = tt;
    has();
    return F;
  }

  const ORDER = ['x', 'k', 'z', 'a', 'p', 'h', 'w', 'o', 'L'];
  /**
   * Схема одной итерации. Возвращает HTML-элемент .cn-net (имя функции — как у рисунка Dense, лист расшифровки
   * sheet.js вызывает netSvg у любого рисунка).
   */
  function netSvg(p, t, phase, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const known = o.known || (() => true);
    const F = frame(p, t, phase);
    const { d, s } = F;
    const sel = o.sel || hlSel(o.hl);
    const rel = related(p, sel);
    const selId = sel ? id(...[sel.g, sel.f, sel.c, sel.i, sel.j, sel.u, sel.v, sel.k].filter((v) => v != null)) : '';
    const live = typeof o.onSelect === 'function';
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : 3);
    const big = (vals) => Math.max(1e-9, ...vals.map((v) => Math.abs(v)));
    const cellEl = (cid, v, show, scale, q, extra) => {
      const cls = ['cn-c'];
      if (!show) cls.push('unk');
      else if (v > 0) cls.push('pos');
      else if (v < 0) cls.push('neg');
      if (rel.has(cid)) cls.push('rel');
      if (cid === selId) cls.push('sel');
      if (extra) cls.push(extra);
      const a = show && scale ? Math.min(1, Math.abs(v) / scale) : 0;
      const attrs = { class: cls.join(' '), style: '--a:' + a.toFixed(3), 'data-cid': cid };
      if (live && q) {
        attrs.tabindex = '0';
        attrs.role = 'button';
        attrs['aria-pressed'] = String(cid === selId);
      }
      const e = H('span', attrs, show ? fmt(v) : '?');
      if (live && q) {
        const go = () => o.onSelect(q);
        e.addEventListener('click', go);
        e.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            go();
          }
        });
      }
      return e;
    };
    const grid = (M, idf, show, scale, qf, extraOf) => H('div', { class: 'cn-g', style: '--cols:' + M[0].length },
      ...M.flatMap((row, i) => row.map((v, j) => cellEl(idf(i, j), v, show, scale, qf ? qf(i, j) : null, extraOf ? extraOf(i, j) : ''))));
    const lab = (txt) => H('span', { class: 'cn-gl' }, MC.fig.rich(txt));
    const isKnown = (c) => !c || !c.key || known(c.key) || (c.alt && !G.plan(p, 'guided', lang).some((x) => x.key === c.key) && known(c.alt));
    const head = (k) => {
      const T = phase === 'bw' ? X.stB : phase === 'up' ? Object.assign({}, X.st, X.stU) : X.st;
      return H('div', { class: 'cn-sh' }, MC.fig.rich(T[k]));
    };
    const cols = [];
    const fl = (n) => (d.F > 1 ? ' · ' + X.filt(n) : '');
    for (const k of ORDER) {
      const c = F.cols[k];
      if (!c) continue;
      const show = isKnown(c);
      const body = [];
      if (k === 'x') {
        const sc = big([].concat(...c.maps.map((m) => [].concat(...m))));
        const shownX = phase === 'bw' && !s.gx ? false : show;
        c.maps.forEach((M, ci) => {
          body.push(H('div', { class: 'cn-gb' + (c.plain ? ' plain' : '') }, d.C > 1 ? lab(X.chan(ci + 1)) : null,
            phase === 'bw' && !s.gx ? grid(s.x, (i, j) => id('x', ci, i, j), true, 0, (i, j) => ({ g: 'x', c: ci, i, j })) : grid(M, (i, j) => id('x', ci, i, j), shownX, sc, (i, j) => ({ g: 'x', c: ci, i, j }))));
        });
        if (phase === 'bw' && !s.gx) body.push(H('span', { class: 'cn-gl muted' }, X.noGx));
      } else if (k === 'k') {
        const sc = big([].concat(...c.K.map((kf) => [].concat(...kf.map((kc) => [].concat(...kc))))));
        c.K.forEach((kf, f) => {
          const parts = kf.map((kc, ci) => H('div', { class: 'cn-gb' }, lab((d.F > 1 ? X.filt(f + 1) : '') + (d.C > 1 ? (d.F > 1 ? ', ' : '') + X.chan(ci + 1) : '')),
            grid(kc, (u, v) => id('k', f, ci, u, v), show, sc, (u, v) => ({ g: 'k', f, c: ci, u, v }))));
          parts.push(H('div', { class: 'cn-gb' }, lab('$b' + (d.F > 1 ? '_{' + (f + 1) + '}' : '') + '$'), H('div', { class: 'cn-g', style: '--cols:1' }, cellEl(id('b', f), c.b[f], show, sc, { g: 'b', f }))));
          body.push(H('div', { class: 'cn-kf' }, ...parts));
        });
      } else if (k === 'z' || k === 'a' || k === 'p') {
        const all = [].concat(...c.maps.map((m) => [].concat(...m)));
        const sc = big(all);
        c.maps.forEach((M, f) => {
          let extraOf = null;
          if (k === 'a' && d.pool && s.pool === 'max' && F.r && phase !== 'up' && F.cols.p && isKnown(F.cols.p)) {
            const arg = F.r.fw.arg[f];
            const win = new Set();
            arg.forEach((row) => row.forEach(([a, b]) => win.add(a + ':' + b)));
            extraOf = (i, j) => (win.has(i + ':' + j) ? 'win' : '');
          }
          body.push(H('div', { class: 'cn-gb' }, d.F > 1 ? lab(X.filt(f + 1)) : null, grid(M, (i, j) => id(k, f, i, j), show, sc, (i, j) => ({ g: k, f, i, j }), extraOf)));
        });
      } else if (k === 'h') {
        const sc = big(c.vec);
        body.push(H('div', { class: 'cn-gb' }, H('div', { class: 'cn-g vec', style: '--cols:1' }, ...c.vec.map((v, kk) => cellEl(id('h', kk), v, show, sc, { g: 'h', k: kk })))));
      } else if (k === 'w') {
        const sc = big([].concat(...c.W, c.c));
        body.push(H('div', { class: 'cn-gb' }, lab('$W$'), grid(c.W, (i, kk) => id('w', i, kk), show, sc, (i, kk) => ({ g: 'w', i, k: kk }))));
        body.push(H('div', { class: 'cn-gb' }, lab('$c$'), H('div', { class: 'cn-g vec', style: '--cols:1' }, ...c.c.map((v, i) => cellEl(id('c', i), v, show, sc, { g: 'c', i })))));
      } else if (k === 'o') {
        const sc = big(c.o);
        if (c.delta) body.push(H('div', { class: 'cn-gb' }, H('div', { class: 'cn-g vec', style: '--cols:1' }, ...c.o.map((v, i) => cellEl(id('o', i), v, show, sc, { g: 'o', i })))));
        else {
          const yv = s.out === 'id' ? c.o : c.yh;
          body.push(H('div', { class: 'cn-gb' }, lab(s.out === 'id' ? '$\\hat y$' : '$\\hat{y}$ (' + (s.out === 'sig' ? '\\sigma' : 'softmax').replace('\\sigma', 'σ') + ')'), H('div', { class: 'cn-g vec', style: '--cols:1' }, ...yv.map((v, i) => cellEl(id('o', i), v, show, big(yv), { g: 'o', i })))));
          body.push(H('div', { class: 'cn-gb' }, lab('$y$'), H('div', { class: 'cn-g vec', style: '--cols:1' }, ...c.y.map((v, i) => cellEl(id('y', i), v, true, big(c.y), null)))));
        }
      } else if (k === 'L') {
        body.push(H('div', { class: 'cn-gb' }, H('div', { class: 'cn-g vec', style: '--cols:1' }, cellEl(id('L'), c.v, show, 0, { g: 'L' }, 'loss'))));
      }
      const hlCol = o.hl && (o.hl.stage === k || (o.hl.stage === 'L' && k === 'L'));
      cols.push(H('div', { class: 'cn-col' + (hlCol ? ' hl' : '') + (k === 'x' && phase === 'bw' && !s.gx ? ' dim' : ''), 'data-st': k }, head(k), H('div', { class: 'cn-cb' }, ...body)));
    }
    const W = o.width || 720;
    const net = H('div', { class: 'cn-net' + (W < 380 ? ' vert' : ''), role: 'group', 'aria-label': X.title + ': ' + X.phase[phase] + fl(1).slice(0, 0) });
    cols.forEach((cEl, k) => {
      if (k) net.append(H('span', { class: 'cn-arr', 'aria-hidden': 'true' }, phase === 'bw' ? '←' : '→'));
      net.append(cEl);
    });
    return net;
  }

  /* ------------------------------------------------------------------ разбор клетки */
  function inspect(p, t, phase, q, lang, known) {
    const X = TX(lang);
    const I = X.ins;
    const G = coreOf();
    const AA = A();
    const s = p.cnn;
    const N = AA.names(s);
    const d = AA.dims(s);
    const tt = phase === 're' ? t + 1 : t;
    const r = AA.runOf(s, tt + 1)[tt];
    const nt = (v) => G.KIT.ntex(v, lang, 4);
    const pn = (v) => G.KIT.pn(v, lang, 4);
    const T = (x) => (x ? '^{(' + x + ')}' : '');
    const kK = tt > 0 ? 'uk_' + (tt - 1) : null;
    const fwOk = (key) => known(key);
    const lines = [];
    const txt = (x) => lines.push({ t: x });
    const tex = (x) => lines.push({ m: x });
    const hid = () => '?';
    const ff = (f) => (d.F > 1 ? ' (' + X.filt(f + 1) + ')' : '');
    const cc = (c) => (d.C > 1 ? ' (' + X.chan(c + 1) + ')' : '');
    let title = '';
    const bwOn = phase === 'bw';
    const b = r.bw;
    if (q.g === 'x') {
      title = I.x(cc(q.c)) + ' $' + N.xT(q.c + 1, q.i + 1, q.j + 1) + ' = ' + nt(s.x[q.c][q.i][q.j]) + '$';
      const terms = [];
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const x = AA.cell(d, i, j, u, v);
        if (x && x[0] === q.i && x[1] === q.j) terms.push({ f, i, j, u, v });
      }
      if (!terms.length) txt(I.none);
      else {
        txt(I.covers(terms.length));
        tex(terms.map((m) => N.zT(m.f + 1, m.i + 1, m.j + 1, tt) + '\\ni ' + N.kT(m.f + 1, q.c + 1, m.u + 1, m.v + 1, tt) + N.xT(q.c + 1, q.i + 1, q.j + 1)).join(',\\quad '));
        if (bwOn) {
          const ok = s.gx ? fwOk('gx_' + t) : fwOk('bz_' + t);
          txt(I.bwd);
          tex(N.dL(N.xT(q.c + 1, q.i + 1, q.j + 1), t) + ' = ' + terms.map((m) => N.dT(m.f + 1, m.i + 1, m.j + 1, t) + N.kT(m.f + 1, q.c + 1, m.u + 1, m.v + 1, t)).join(' + '));
          if (ok) tex('= ' + terms.map((m) => pn(b.dz[m.f][m.i][m.j]) + '\\cdot ' + pn(r.net.K[m.f][q.c][m.u][m.v])).join(' + ') + ' = ' + nt(b.gX[q.c][q.i][q.j]));
          if (!ok) txt(X.hidden);
        }
      }
    } else if (q.g === 'k' || q.g === 'b') {
      const isB = q.g === 'b';
      const kv = isB ? r.net.b[q.f] : r.net.K[q.f][q.c][q.u][q.v];
      const kT = isB ? N.bT(q.f + 1, tt) : N.kT(q.f + 1, q.c + 1, q.u + 1, q.v + 1, tt);
      const okV = fwOk(kK) && (phase !== 'up' || fwOk('uk_' + t));
      title = (isB ? I.b(ff(q.f)) : I.k(ff(q.f) + cc(q.c))) + ' $' + kT + (okV && phase !== 'up' ? ' = ' + nt(kv) : '') + '$';
      const ws = [];
      for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
        if (isB) ws.push({ i, j, x: [0, 0] });
        else {
          const x = AA.cell(d, i, j, q.u, q.v);
          if (x) ws.push({ i, j, x });
        }
      }
      if (isB) txt(I.bias);
      else txt(I.used(ws.length));
      const okG = fwOk('gk_' + t);
      const lhs = N.dL(isB ? N.bT(q.f + 1) : N.kT(q.f + 1, q.c + 1, q.u + 1, q.v + 1), t);
      const sym = ws.map((w) => N.dT(q.f + 1, w.i + 1, w.j + 1, t) + (isB ? '' : N.xT(q.c + 1, w.x[0] + 1, w.x[1] + 1))).join(' + ');
      const nums = ws.map((w) => pn(b.dz[q.f][w.i][w.j]) + (isB ? '' : '\\cdot ' + pn(s.x[q.c][w.x[0]][w.x[1]]))).join(' + ');
      const g = isB ? b.gb[q.f] : b.gK[q.f][q.c][q.u][q.v];
      if (phase !== 're') {
        tex(lhs + ' = ' + (sym || '0'));
        if (okG && sym) tex('= ' + nums + ' = ' + nt(g));
        else if (sym) txt(X.hidden);
      }
      if (phase === 'up') {
        const nx = AA.runOf(s, t + 1)[t + 1].net;
        const nv = isB ? nx.b[q.f] : nx.K[q.f][q.c][q.u][q.v];
        const ok = fwOk('uk_' + t);
        tex((isB ? N.bT(q.f + 1, t + 1) : N.kT(q.f + 1, q.c + 1, q.u + 1, q.v + 1, t + 1)) + ' = ' + kT + ' + \\bigl(-\\eta\\,' + lhs + '\\bigr)' + (ok ? ' = ' + nt(kv) + ' + (' + nt(-s.eta) + ')\\cdot ' + pn(g) + ' = ' + nt(nv) : ''));
      }
    } else if (q.g === 'z') {
      title = I.z(ff(q.f)) + ' $' + N.zT(q.f + 1, q.i + 1, q.j + 1, tt) + '$';
      txt(I.window);
      const terms = [];
      const prods = [];
      for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const x = AA.cell(d, q.i, q.j, u, v);
        if (!x) continue;
        terms.push(N.kT(q.f + 1, c + 1, u + 1, v + 1, tt) + N.xT(c + 1, x[0] + 1, x[1] + 1));
        prods.push(pn(r.net.K[q.f][c][u][v]) + '\\cdot ' + pn(s.x[c][x[0]][x[1]]));
      }
      const ok = fwOk('cv_' + tt);
      const kOk = fwOk(kK);
      tex(N.zT(q.f + 1, q.i + 1, q.j + 1, tt) + ' = ' + terms.join(' + ') + ' + ' + N.bT(q.f + 1, tt));
      if (kOk || ok) tex((kOk ? '= ' + prods.join(' + ') + ' + ' + pn(r.net.b[q.f]) : '') + (ok ? (kOk ? ' = ' : '= ') + nt(r.fw.z[q.f][q.i][q.j]) : ''));
      if (!ok) txt(X.hidden);
      if (bwOn) {
        const okB = fwOk('bz_' + t);
        txt(I.bwd);
        tex(N.dT(q.f + 1, q.i + 1, q.j + 1, t) + ' = ' + N.dL(N.aT(q.f + 1, q.i + 1, q.j + 1), t) + "\\,\\varphi'(" + N.zT(q.f + 1, q.i + 1, q.j + 1, t) + ')' + (okB ? ' = ' + pn(b.ga[q.f][q.i][q.j]) + '\\cdot ' + pn(b.phi[q.f][q.i][q.j]) + ' = ' + nt(b.dz[q.f][q.i][q.j]) : ''));
        if (!okB) txt(X.hidden);
      }
    } else if (q.g === 'a') {
      title = I.a(ff(q.f)) + ' $' + N.aT(q.f + 1, q.i + 1, q.j + 1, tt) + '$';
      txt(I.act);
      const ok = fwOk('ac_' + tt);
      const zv = r.fw.z[q.f][q.i][q.j];
      const AT = { relu: '\\max(0,\\ ', sig: '\\sigma(', tanh: '\\tanh(' }[s.act];
      tex(N.aT(q.f + 1, q.i + 1, q.j + 1, tt) + ' = ' + AT + N.zT(q.f + 1, q.i + 1, q.j + 1, tt) + ')' + (ok ? ' = ' + AT + nt(zv) + ') = ' + nt(r.fw.a[q.f][q.i][q.j]) : ''));
      if (!ok) txt(X.hidden);
      if (d.pool && s.pool === 'max' && r.fw.arg) {
        const won = r.fw.arg[q.f].some((row) => row.some(([a, bb]) => a === q.i && bb === q.j));
        if (ok) txt(won ? I.winner : I.notWin);
      }
      if (bwOn) {
        const okB = fwOk(d.pool ? 'bp_' + t : 'bh_' + t);
        txt(I.grad);
        tex(N.dL(N.aT(q.f + 1, q.i + 1, q.j + 1), t) + (okB ? ' = ' + nt(b.ga[q.f][q.i][q.j]) : ''));
        if (!okB) txt(X.hidden);
      }
    } else if (q.g === 'p') {
      title = I.p(ff(q.f)) + ' $' + N.pT(q.f + 1, q.i + 1, q.j + 1, tt) + '$';
      txt(I.pool(s.pool));
      const cs = AA.poolCells(d, q.i, q.j);
      const ok = fwOk('pl_' + tt);
      const op = s.pool === 'max' ? '\\max(' : '\\tfrac14(';
      const jn = s.pool === 'max' ? ',\\allowbreak\\ ' : ' + '; // запятые внутри max — места переноса в узкой колонке
      tex(N.pT(q.f + 1, q.i + 1, q.j + 1, tt) + ' = ' + op + cs.map(([a, bb]) => N.aT(q.f + 1, a + 1, bb + 1, tt)).join(jn) + ')');
      if (ok) tex('= ' + op + cs.map(([a, bb]) => nt(r.fw.a[q.f][a][bb])).join(jn) + ') = ' + nt(r.fw.P[q.f][q.i][q.j]));
      if (!ok) txt(X.hidden);
      if (bwOn) {
        const okB = fwOk('bh_' + t);
        txt(I.grad);
        tex(N.dL(N.pT(q.f + 1, q.i + 1, q.j + 1), t) + (okB ? ' = ' + nt(b.gP[q.f][q.i][q.j]) : ''));
        if (!okB) txt(X.hidden);
      }
    } else if (q.g === 'h') {
      const [f, i, j] = AA.unflat(d, q.k);
      const src = d.pool ? N.pT(f + 1, i + 1, j + 1, tt) : N.aT(f + 1, i + 1, j + 1, tt);
      title = I.h + ' $' + N.hT(q.k + 1, tt) + '$';
      txt(I.flat('$' + N.hT(q.k + 1, tt) + ' = ' + src + '$'));
      if (bwOn) {
        const okB = fwOk('bh_' + t);
        txt(I.wsum);
        tex(N.dL(N.hT(q.k + 1), t) + ' = ' + Array.from({ length: d.nO }, (_, o) => N.wT(o + 1, q.k + 1, t) + N.dOT(o + 1, t)).join(' + ') +
          (okB ? ' = ' + Array.from({ length: d.nO }, (_, o) => pn(r.net.W[o][q.k]) + '\\cdot ' + pn(b.dO[o])).join(' + ') + ' = ' + nt(b.gh[q.k]) : ''));
        if (!okB) txt(X.hidden);
      }
    } else if (q.g === 'w' || q.g === 'c') {
      const isC = q.g === 'c';
      title = (isC ? I.c : I.w) + ' $' + (isC ? N.cT(q.i + 1, tt) : N.wT(q.i + 1, q.k + 1, tt)) + '$';
      const okG = fwOk('gf_' + t);
      if (bwOn || phase === 'up') {
        tex(N.dL(isC ? N.cT(q.i + 1) : N.wT(q.i + 1, q.k + 1), t) + ' = ' + N.dOT(q.i + 1, t) + (isC ? '' : N.hT(q.k + 1, t)) + (okG ? ' = ' + (isC ? nt(b.dO[q.i]) : pn(b.dO[q.i]) + '\\cdot ' + pn(r.fw.h[q.k]) + ' = ' + nt(b.gW[q.i][q.k])) : ''));
        if (!okG) txt(X.hidden);
      } else {
        txt(I.out);
        tex(N.oT(q.i + 1, tt) + ' = ' + Array.from({ length: d.flat }, (_, k) => N.wT(q.i + 1, k + 1, tt) + N.hT(k + 1, tt)).join(' + ') + ' + ' + N.cT(q.i + 1, tt));
      }
    } else if (q.g === 'o') {
      title = I.o + ' $' + N.oT(q.i + 1, tt) + '$';
      if (bwOn) {
        const ok = fwOk('o_' + t);
        tex(N.dOT(q.i + 1, t) + ' = ' + (b.simple ? N.yhT(q.i + 1, t) + ' - ' + N.yT(q.i + 1) : '(' + N.yhT(q.i + 1, t) + ' - ' + N.yT(q.i + 1) + ')\\,' + N.yhT(q.i + 1, t) + '(1 - ' + N.yhT(q.i + 1, t) + ')') + (ok ? ' = ' + nt(b.dO[q.i]) : ''));
        if (!ok) txt(X.hidden);
      } else {
        const ok = fwOk('fc_' + tt);
        txt(I.out);
        tex(N.oT(q.i + 1, tt) + ' = ' + Array.from({ length: d.flat }, (_, k) => N.wT(q.i + 1, k + 1, tt) + N.hT(k + 1, tt)).join(' + ') + ' + ' + N.cT(q.i + 1, tt) + (ok ? ' = ' + nt(r.fw.o[q.i]) : ''));
        if (s.out !== 'id') tex(N.yhT(q.i + 1, tt) + ' = ' + (s.out === 'sig' ? '\\sigma(' + N.oT(q.i + 1, tt) + ')' : '\\operatorname{softmax}(\\mathbf o)_{' + (q.i + 1) + '}') + (ok ? ' = ' + nt(r.fw.yh[q.i]) : ''));
        if (!ok) txt(X.hidden);
      }
    } else if (q.g === 'L') {
      title = I.L + ' $' + N.LT(tt) + '$';
      const ok = fwOk('loss_' + tt);
      tex(N.LT(tt) + (ok ? ' = ' + nt(r.L) : ''));
      if (!ok) txt(X.hidden);
    }
    return { title, lines };
  }

  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const AA = A();
    const s = p.cnn;
    const d = AA.dims(s);
    const el = H('div', { class: 'nn-fig cn-fig' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: X.kicker, title: X.title });
    const U = () => Math.max(1, G.updatesOf(p));
    const pref = MC.storage.get('cnn-view', {}) || {};
    let phase = PHASES.includes(pref.phase) ? pref.phase : 'fw';
    let t = 0;
    let sel = null;
    let timer = null;
    const seg = H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': X.title }, PHASES.map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-ph': k, 'aria-checked': String(k === phase) }, X.phase[k]);
      b.addEventListener('click', () => { phase = k; MC.storage.set('cnn-view', { phase }); draw(); });
      return b;
    }));
    const iterBox = H('div', { class: 'tr-seg nn-iter', role: 'radiogroup', 'aria-label': X.iter });
    const wrap = H('div', { class: 'nn-net-wrap cn-net-wrap' });
    // «Окно свёртки»: окно ядра проходит по клеткам карты Z
    const cells = [];
    for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) cells.push({ g: 'z', f, i, j });
    const posOf = () => (sel && sel.g === 'z' ? cells.findIndex((q) => q.f === sel.f && q.i === sel.i && q.j === sel.j) : -1);
    const stepWin = (dd) => {
      const k = posOf();
      sel = cells[(k < 0 ? (dd > 0 ? -1 : 0) : k) + dd < 0 ? cells.length - 1 : ((k < 0 ? (dd > 0 ? -1 : 0) : k) + dd) % cells.length];
      if (phase === 'up') phase = 'fw';
      draw();
    };
    const stop = () => {
      if (timer) root.clearInterval(timer);
      timer = null;
      playB.replaceChildren(MC.ui.icon('play'));
      playB.setAttribute('aria-label', X.play);
      playB.title = X.play;
    };
    const prevB = MC.ui.button('', { small: true, icon: 'back', title: X.prev });
    prevB.setAttribute('aria-label', X.prev);
    prevB.addEventListener('click', () => { stop(); stepWin(-1); });
    const nextB = MC.ui.button('', { small: true, icon: 'arrow', title: X.next });
    nextB.setAttribute('aria-label', X.next);
    nextB.addEventListener('click', () => { stop(); stepWin(1); });
    const playB = MC.ui.button('', { small: true, icon: 'play', title: X.play });
    playB.setAttribute('aria-label', X.play);
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    playB.addEventListener('click', () => {
      if (timer) return stop();
      stepWin(1);
      if (reduce) return undefined;
      timer = root.setInterval(() => {
        if (!el.isConnected) return stop();
        if (posOf() === cells.length - 1) return stop();
        return stepWin(1);
      }, 1300);
      playB.replaceChildren(MC.ui.icon('pause'));
      playB.setAttribute('aria-label', X.pause);
      playB.title = X.pause;
      return undefined;
    });
    const winBar = H('div', { class: 'cn-win', role: 'toolbar', 'aria-label': X.win }, H('span', { class: 'tr-label' }, X.win), prevB, playB, nextB, H('span', { class: 'cn-win-h' }, X.winHint));
    const insp = H('div', { class: 'nn-insp cn-insp', hidden: true, tabindex: '-1' });
    fig.plot.append(wrap);
    fig.controls.append(H('div', { class: 'nn-fig-ctl' }, seg, iterBox), winBar);
    el.append(insp);
    insp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { sel = null; stop(); draw(); }
    });
    function choose(q) {
      stop();
      const same = sel && JSON.stringify(sel) === JSON.stringify(q);
      sel = same ? null : q;
      draw();
    }
    function drawInsp(known) {
      if (!sel) {
        insp.hidden = true;
        insp.replaceChildren();
        return;
      }
      const R = inspect(p, Math.min(t, U() - 1), phase, sel, lang, known);
      insp.hidden = false;
      const close = MC.ui.button('', { small: true, icon: 'close', title: X.close });
      close.setAttribute('aria-label', X.close);
      close.addEventListener('click', () => { sel = null; stop(); draw(); });
      const body = H('div', { class: 'cn-insp-b' }, ...R.lines.map((l) => (l.m ? H('div', { class: 'cn-insp-m' }, MC.math.tex('\\displaystyle ' + l.m, false)) : H('p', null, MC.fig.rich(l.t)))));
      const tail = [];
      if (o.ask) {
        const b = MC.ui.button(X.ask, { small: true, icon: 'chat' });
        b.addEventListener('click', () => o.ask(X.askText(R.title.replace(/\$/g, ''))));
        tail.push(H('div', { class: 'cn-insp-f' }, b));
      }
      insp.replaceChildren(H('div', { class: 'nn-insp-h' }, H('div', { class: 'nn-insp-ht' }, H('strong', null, MC.fig.rich(R.title))), close), body, ...tail);
    }
    function draw(netOnly) {
      const n = U();
      if (t > n - 1) t = n - 1;
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.ph === phase)));
      iterBox.hidden = n < 2;
      iterBox.replaceChildren(...Array.from({ length: n }, (_, k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === t) }, X.iterN(k));
        b.addEventListener('click', () => { t = k; draw(); });
        return b;
      }));
      const known = knownFn(p, o.mode, lang);
      const focused = root.document && root.document.activeElement && root.document.activeElement.getAttribute && root.document.activeElement.getAttribute('data-cid');
      wrap.replaceChildren(netSvg(p, t, phase, { lang, known, width: wrap.clientWidth || host.clientWidth || 720, sel, onSelect: choose }));
      if (focused) {
        const f = wrap.querySelector('[data-cid="' + focused + '"]');
        if (f && f.focus) f.focus({ preventScroll: true });
      }
      fig.note.replaceChildren(MC.fig.rich(X.phaseHint[phase] + ' ' + X.unknown + ' ' + X.pickHint));
      winBar.hidden = phase === 'up';
      if (!netOnly) drawInsp(known);
    }
    draw();
    let ro = null;
    let lastW = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = wrap.clientWidth;
        if (Math.abs(w - lastW) > 40) { lastW = w; draw(true); }
      });
      ro.observe(wrap);
    }
    return {
      update(key) {
        const q = phaseOfKey(key, U());
        if (q) { phase = q.phase; t = Math.min(q.t, U() - 1); }
        draw();
      },
      select(q) { sel = q; draw(); },
      destroy() { stop(); if (ro) ro.disconnect(); },
    };
  }

  MC.cnnViews = { mount, netSvg, knownFn, phaseOfKey, related, inspect, frame, PHASES, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
