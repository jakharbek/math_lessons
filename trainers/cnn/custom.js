/* =====================================================================================
 * Тренажёр «Свёрточная сеть» — «Своя сеть» (конструктор задачи) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js (как у тренажёров «Обратное распространение» и «Нейронная сеть»):
 * заказ, лента задач, шаги с полями, значки поля, контрольная, печать, резервная копия. Отличия задаются здесь:
 * ядро MC.cnnTrainer._pure, рисунок MC.cnnViews, ключ хранения mc:cnn-trainer[:язык], разделы #cn-order и #cn-solve,
 * «Полная расшифровка» (MC.nnSheet с рисунком MC.cnnViews) под шагами задачи и «Своя сеть» под заказом.
 *
 * «Своя сеть»: каналы и размер входа, фильтры, ядро, шаг, отступ, активация, пулинг, выходы, потери, η, шагов
 * обучения, градиент по входу; числа X, K, b, W, c, y — вручную, готовыми ядрами (края, диагональ, среднее) или
 * «Случайные числа». Размер карты считается на месте: (H + 2p − k)/s + 1. «Добавить задачу» проверяет сеть так же,
 * как задачу от ИИ (validate): пределы, совместимость выхода и потерь, излом ReLU, ничьи в max-пулинге, переполнение.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const A = MC.nnArch.cnn;
  const STR = {
    ru: {
      title: 'Своя сеть', sub: 'Соберите свёрточную сеть и числа сами — тренажёр сделает из них задачу со всеми шагами и полной расшифровкой.',
      C: 'Каналов', Hh: 'Высота', Ww: 'Ширина', F: 'Фильтров', k: 'Ядро', st: 'Шаг $s$', pad: 'Отступ $p$', act: 'Активация', pool: 'Пулинг', pst: 'Шаг пулинга',
      nO: 'Выходов', out: 'Выход', loss: 'Потери', eta: 'Темп обучения η', steps: 'Шагов обучения', gx: 'Найти и $\\partial L/\\partial X$',
      pools: { none: 'нет', max: 'max 2×2', avg: 'среднее 2×2' }, outs: { id: 'линейный', sig: 'сигмоида', softmax: 'softmax' },
      losses: { mse: 'квадратичные ½Σ(ŷ − y)²', bce: 'перекрёстная энтропия (сигмоида)', ce: 'перекрёстная энтропия (softmax)' },
      size: (H, p, k, s, o) => '(' + H + ' + 2·' + p + ' − ' + k + ') / ' + s + ' + 1 = ' + o, shape: 'Форма', lim: (n, m) => n + ' из ' + m,
      limits: { map: 'клеток карт', ker: 'весов ядер', flat: 'длина h', w: 'весов выхода' },
      nums: 'Числа задачи', X: (c, C) => 'Вход X' + (C > 1 ? ', канал ' + c : ''), K: (f, c, F, C) => 'Ядро' + (F > 1 ? ' фильтра ' + f : '') + (C > 1 ? ', канал ' + c : ''), b: 'Сдвиги b', W: 'Веса W', c: 'Сдвиги c', y: 'Ответ y',
      preset: 'Готовое ядро:', presets: { vert: 'вертикальный край', hor: 'горизонтальный край', diag: 'диагональ', avg: 'среднее', id: 'центр' },
      random: 'Случайные числа', add: 'Добавить задачу', added: 'Задача добавлена в список.',
      bad: 'Сеть не подходит:', badNum: (s) => 'не число: «' + s + '»', badShape: 'ядро больше входа или карта получилась пустой — измените размер, ядро, шаг или отступ',
      over: (what, n, m) => what + ': ' + n + ' больше ' + m, poolSmall: 'для пулинга карта должна быть не меньше 2×2',
      needSoft: 'softmax на выходе — только с перекрёстной энтропией (softmax) и хотя бы двумя выходами',
      needCe: 'перекрёстной энтропии (softmax) нужен выход softmax, а ответ y — один 1, остальные 0',
      needBce: 'перекрёстной энтропии (сигмоида) нужен выход «сигмоида», а y — от 0 до 1',
      needMse: 'квадратичные потери — с линейным выходом или сигмоидой', gxBig: 'градиент по входу — только если клеток входа не больше 16',
      name: (s) => 'Своя сеть ' + s, story: (s) => 'Свёрточная сеть ' + s + '. Числа задали вы.',
      idea: 'Своя сеть: те же шаги — свёртка, активация, пулинг, выход, потери, обратный проход до ядра, обновление и проверка.',
    },
    en: {
      title: 'Your own network', sub: 'Build a convolutional network and its numbers yourself — the trainer turns them into a problem with all the steps and the full decoding.',
      C: 'Channels', Hh: 'Height', Ww: 'Width', F: 'Filters', k: 'Kernel', st: 'Stride $s$', pad: 'Padding $p$', act: 'Activation', pool: 'Pooling', pst: 'Pooling stride',
      nO: 'Outputs', out: 'Output', loss: 'Loss', eta: 'Learning rate η', steps: 'Training steps', gx: 'Also find $\\partial L/\\partial X$',
      pools: { none: 'none', max: 'max 2×2', avg: 'average 2×2' }, outs: { id: 'linear', sig: 'sigmoid', softmax: 'softmax' },
      losses: { mse: 'squared ½Σ(ŷ − y)²', bce: 'cross-entropy (sigmoid)', ce: 'cross-entropy (softmax)' },
      size: (H, p, k, s, o) => '(' + H + ' + 2·' + p + ' − ' + k + ') / ' + s + ' + 1 = ' + o, shape: 'Shape', lim: (n, m) => n + ' of ' + m,
      limits: { map: 'map cells', ker: 'kernel weights', flat: 'length of h', w: 'output weights' },
      nums: 'The numbers', X: (c, C) => 'Input X' + (C > 1 ? ', channel ' + c : ''), K: (f, c, F, C) => 'Kernel' + (F > 1 ? ' of filter ' + f : '') + (C > 1 ? ', channel ' + c : ''), b: 'Biases b', W: 'Weights W', c: 'Biases c', y: 'Answer y',
      preset: 'Ready kernel:', presets: { vert: 'vertical edge', hor: 'horizontal edge', diag: 'diagonal', avg: 'average', id: 'centre' },
      random: 'Random numbers', add: 'Add the problem', added: 'The problem is added to the list.',
      bad: 'The network does not fit:', badNum: (s) => 'not a number: “' + s + '”', badShape: 'the kernel is larger than the input or the map came out empty — change the size, kernel, stride or padding',
      over: (what, n, m) => what + ': ' + n + ' is more than ' + m, poolSmall: 'for pooling the map must be at least 2×2',
      needSoft: 'a softmax output goes only with cross-entropy (softmax) and at least two outputs',
      needCe: 'cross-entropy (softmax) needs a softmax output and y with one 1 and the rest 0',
      needBce: 'cross-entropy (sigmoid) needs a sigmoid output and y from 0 to 1',
      needMse: 'the squared loss goes with a linear or sigmoid output', gxBig: 'the input gradient only if the input has at most 16 cells',
      name: (s) => 'Your network ' + s, story: (s) => 'A convolutional network ' + s + '. You chose the numbers.',
      idea: 'Your own network: the same steps — convolution, activation, pooling, output, loss, the backward pass down to the kernel, update and check.',
    },
    uz: {
      title: 'O‘z tarmog‘ingiz', sub: 'Svyortkali tarmoq va sonlarni o‘zingiz tuzing — trenajyor ulardan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.',
      C: 'Kanallar', Hh: 'Balandlik', Ww: 'Kenglik', F: 'Filtrlar', k: 'Yadro', st: 'Qadam $s$', pad: 'To‘ldirish $p$', act: 'Aktivatsiya', pool: 'Puling', pst: 'Puling qadami',
      nO: 'Chiqishlar', out: 'Chiqish', loss: 'Yo‘qotish', eta: 'O‘rganish tezligi η', steps: 'O‘qitish qadamlari', gx: '$\\partial L/\\partial X$ ni ham topish',
      pools: { none: 'yo‘q', max: 'max 2×2', avg: 'o‘rtacha 2×2' }, outs: { id: 'chiziqli', sig: 'sigmoida', softmax: 'softmax' },
      losses: { mse: 'kvadratik ½Σ(ŷ − y)²', bce: 'kross-entropiya (sigmoida)', ce: 'kross-entropiya (softmax)' },
      size: (H, p, k, s, o) => '(' + H + ' + 2·' + p + ' − ' + k + ') / ' + s + ' + 1 = ' + o, shape: 'Shakl', lim: (n, m) => m + ' tadan ' + n,
      limits: { map: 'xarita kataklari', ker: 'yadro vaznlari', flat: 'h uzunligi', w: 'chiqish vaznlari' },
      nums: 'Masala sonlari', X: (c, C) => 'Kirish X' + (C > 1 ? ', ' + c + '-kanal' : ''), K: (f, c, F, C) => 'Yadro' + (F > 1 ? ', ' + f + '-filtr' : '') + (C > 1 ? ', ' + c + '-kanal' : ''), b: 'Siljishlar b', W: 'Vaznlar W', c: 'Siljishlar c', y: 'Javob y',
      preset: 'Tayyor yadro:', presets: { vert: 'vertikal chegara', hor: 'gorizontal chegara', diag: 'diagonal', avg: 'o‘rtacha', id: 'markaz' },
      random: 'Tasodifiy sonlar', add: 'Masalani qo‘shish', added: 'Masala ro‘yxatga qo‘shildi.',
      bad: 'Tarmoq mos emas:', badNum: (s) => 'son emas: «' + s + '»', badShape: 'yadro kirishdan katta yoki xarita bo‘sh chiqdi — o‘lcham, yadro, qadam yoki to‘ldirishni o‘zgartiring',
      over: (what, n, m) => what + ': ' + n + ' — ' + m + ' dan ko‘p', poolSmall: 'puling uchun xarita kamida 2×2 bo‘lishi kerak',
      needSoft: 'chiqishdagi softmax faqat kross-entropiya (softmax) bilan va kamida ikki chiqish bilan',
      needCe: 'kross-entropiyaga (softmax) softmax chiqish kerak, y esa — bitta 1, qolganlari 0',
      needBce: 'kross-entropiyaga (sigmoida) sigmoida chiqish kerak, y — 0 dan 1 gacha',
      needMse: 'kvadratik yo‘qotish — chiziqli yoki sigmoida chiqish bilan', gxBig: 'kirish bo‘yicha gradiyent — faqat kirish kataklari 16 tadan oshmasa',
      name: (s) => 'O‘z tarmog‘ingiz ' + s, story: (s) => 'Svyortkali tarmoq ' + s + '. Sonlarni siz tanladingiz.',
      idea: 'O‘z tarmog‘ingiz: o‘sha qadamlar — svyortka, aktivatsiya, puling, chiqish, yo‘qotish, yadrogacha teskari o‘tish, yangilash va tekshiruv.',
    },
  };

  /** Готовые ядра k×k. */
  const PRESETS = {
    2: { vert: [[-1, 1], [-1, 1]], hor: [[-1, -1], [1, 1]], diag: [[1, 0], [0, -1]], avg: [[0.25, 0.25], [0.25, 0.25]], id: [[1, 0], [0, 0]] },
    3: { vert: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], hor: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], diag: [[1, 0, -1], [0, 1, 0], [-1, 0, 1]], avg: [[0, 0.25, 0], [0.25, 0, 0.25], [0, 0.25, 0]], id: [[0, 0, 0], [0, 1, 0], [0, 0, 0]] },
  };
  const DEF = { C: 1, H: 3, W: 3, F: 1, k: 2, stride: 1, pad: 0, act: 'relu', pool: 'none', pstride: 2, nO: 1, out: 'id', loss: 'mse', eta: 0.1, steps: 1, gx: false };
  const rnd = (vals) => vals[Math.floor(Math.random() * vals.length)];
  const keepA = (a, n, f) => Array.from({ length: n }, (_, i) => (a && a[i] != null ? a[i] : f(i)));
  /** Размеры карт по настройкам (или null, если карта пустая). */
  function dimsOf(s) {
    const x = Array.from({ length: s.C }, () => Array.from({ length: s.H }, () => new Array(s.W).fill(0)));
    const K = Array.from({ length: s.F }, () => Array.from({ length: s.C }, () => Array.from({ length: s.k }, () => new Array(s.k).fill(0))));
    const d = A.dims({ x, K, stride: s.stride, pad: s.pad, pool: s.pool, pstride: s.pstride, W: new Array(s.nO).fill([]) });
    return d.Ho >= 1 && d.Wo >= 1 && (!d.pool || (d.Hp >= 1 && d.Wp >= 1)) ? d : null;
  }
  /** Места под числа по размерам сети, прежние числа сохраняются. */
  function shape(s) {
    s.x = keepA(s.x, s.C, (c) => Array.from({ length: s.H }, (_, i) => Array.from({ length: s.W }, (_, j) => (i + j + c) % 3)));
    s.x = s.x.map((ch) => keepA(ch, s.H, () => []).map((row, i) => keepA(row, s.W, (j) => (i + j) % 3)));
    s.K = keepA(s.K, s.F, (f) => Array.from({ length: s.C }, () => (f % 2 ? PRESETS[s.k].hor : PRESETS[s.k].vert).map((r) => r.slice())));
    s.K = s.K.map((kf, f) => keepA(kf, s.C, () => PRESETS[s.k][f % 2 ? 'hor' : 'vert'].map((r) => r.slice())).map((kc) => keepA(kc, s.k, () => []).map((row, u) => keepA(row, s.k, (v) => (u === v ? 1 : 0)))));
    s.b = keepA(s.b, s.F, () => 0);
    const d = dimsOf(s);
    const flat = d ? d.flat : 1;
    s.Wm = keepA(s.Wm, s.nO, () => []).map((row, i) => keepA(row, flat, (k) => ((i + k) % 2 ? -0.5 : 0.5)));
    s.c = keepA(s.c, s.nO, () => 0);
    s.y = keepA(s.y, s.nO, (i) => (i === 0 ? 1 : 0));
    return d;
  }
  /* Случайные числа, которые проходят проверку тренажёра: без излома ReLU (z = 0) и без ничьих в max-пулинге — до 80 попыток. */
  function randomGood(s, lang) {
    const G = MC.cnnTrainer && MC.cnnTrainer._pure;
    for (let n = 0; n < 80; n++) {
      randomize(s);
      if (!G || !dimsOf(s)) return false;
      const v = G.validate({ kind: 'cnn', level: 2, title: 'x', story: 'x', idea: 'x', cnn: JSON.parse(JSON.stringify(specOf(s))) }, lang || 'ru', { source: 'custom' });
      if (v.ok) return true;
    }
    return false;
  }
  function randomize(s) {
    s.x = Array.from({ length: s.C }, () => Array.from({ length: s.H }, () => Array.from({ length: s.W }, () => rnd([0, 1, 2]))));
    s.K = Array.from({ length: s.F }, () => Array.from({ length: s.C }, () => Array.from({ length: s.k }, () => Array.from({ length: s.k }, () => rnd([-1, 0, 1])))));
    s.b = Array.from({ length: s.F }, () => rnd([0, 0.5, -0.5]));
    const d = dimsOf(s);
    s.Wm = Array.from({ length: s.nO }, () => Array.from({ length: d ? d.flat : 1 }, () => rnd([-1, -0.5, 0.5, 1])));
    s.c = Array.from({ length: s.nO }, () => 0);
    if (s.loss === 'ce') {
      const k = Math.floor(Math.random() * s.nO);
      s.y = Array.from({ length: s.nO }, (_, i) => (i === k ? 1 : 0));
    } else if (s.loss === 'bce') s.y = Array.from({ length: s.nO }, () => rnd([0, 1]));
    else s.y = Array.from({ length: s.nO }, () => rnd([1, 2, -1]));
  }
  const parseNum = (t) => {
    const v = Number(String(t).trim().replace(/\s+/g, '').replace(',', '.').replace('−', '-'));
    return Number.isFinite(v) ? v : NaN;
  };
  const showNum = (v, lang) => (lang === 'en' ? String(v) : String(v).replace('.', ',')).replace('-', '−');
  const specOf = (s) => ({ x: s.x, K: s.K, b: s.b, stride: s.stride, pad: s.pad, act: s.act, pool: s.pool, pstride: s.pstride, W: s.Wm, c: s.c, out: s.out, loss: s.loss, y: s.y, eta: s.eta, steps: s.steps, gx: !!s.gx });

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const S = STR[lang] || STR.ru;
    const AN = A.ACT_NAME[lang] || A.ACT_NAME.ru;
    const G = ctx.G;
    const s = Object.assign({}, DEF, MC.storage.get('cnn-custom', null) || {});
    const fix = () => {
      s.C = Math.min(2, Math.max(1, s.C | 0));
      s.F = Math.min(2, Math.max(1, s.F | 0));
      s.H = Math.min(6, Math.max(3, s.H | 0));
      s.W = Math.min(6, Math.max(3, s.W | 0));
      if (![2, 3].includes(s.k)) s.k = 2;
      s.nO = Math.min(3, Math.max(1, s.nO | 0));
    };
    fix();
    shape(s);
    const el = H('details', { class: 'nn-custom tr-card cn-custom' });
    const body = H('div', { class: 'nn-custom-in' });
    el.append(H('summary', { class: 'nn-custom-sum' }, H('b', null, S.title), H('span', { class: 'tr-note-small' }, ' — ' + S.sub)), body);
    const msg = H('div', { class: 'nn-custom-msg', 'aria-live': 'polite' });
    const keep = () => MC.storage.set('cnn-custom', s);
    const sel = (opts, cur, on, label) => {
      const e = H('select', { class: 'nn-select', 'aria-label': label }, opts.map(([v, t]) => H('option', { value: String(v), selected: String(v) === String(cur) ? '' : null }, t)));
      e.addEventListener('change', () => on(e.value));
      return e;
    };
    const cell = (get, set, label) => {
      const i = H('input', { class: 'nn-num', inputmode: 'decimal', value: showNum(get(), lang), 'aria-label': label, size: '5' });
      i.addEventListener('input', () => {
        const v = parseNum(i.value);
        i.classList.toggle('bad', !Number.isFinite(v));
        if (Number.isFinite(v)) { set(v); keep(); }
      });
      return i;
    };
    const field = (label, ctl) => H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, MC.fig.rich(label)), ctl);
    const re = (fn) => (v) => { fn(v); fix(); shape(s); keep(); render(); };
    const nums = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, k) => [lo + k, String(lo + k)]);
    function render() {
      const d = dimsOf(s);
      const arch = H('div', { class: 'cn-arch' },
        field(S.C, sel(nums(1, 2), s.C, re((v) => (s.C = +v)), S.C)),
        field(S.Hh, sel(nums(3, 6), s.H, re((v) => (s.H = +v)), S.Hh)),
        field(S.Ww, sel(nums(3, 6), s.W, re((v) => (s.W = +v)), S.Ww)),
        field(S.F, sel(nums(1, 2), s.F, re((v) => (s.F = +v)), S.F)),
        field(S.k, sel([[2, '2×2'], [3, '3×3']], s.k, re((v) => { s.k = +v; s.K = null; }), S.k)),
        field(S.st, sel(nums(1, 2), s.stride, re((v) => (s.stride = +v)), 's')),
        field(S.pad, sel(nums(0, 1), s.pad, re((v) => (s.pad = +v)), 'p')),
        field(S.act, sel(A.ACTS.map((a) => [a, AN[a]]), s.act, re((v) => (s.act = v)), S.act)),
        field(S.pool, sel(A.POOLS.map((a) => [a, S.pools[a]]), s.pool, re((v) => (s.pool = v)), S.pool)),
        s.pool !== 'none' ? field(S.pst, sel(nums(1, 2), s.pstride, re((v) => (s.pstride = +v)), S.pst)) : null,
        field(S.nO, sel(nums(1, 3), s.nO, re((v) => (s.nO = +v)), S.nO)),
        field(S.out, sel(A.OUTS.map((a) => [a, S.outs[a]]), s.out, re((v) => {
          s.out = v;
          if (v === 'softmax') { s.loss = 'ce'; if (s.nO < 2) s.nO = 2; }
          if (v === 'id') s.loss = 'mse';
        }), S.out)),
        field(S.loss, sel(A.LOSSES.map((k) => [k, S.losses[k]]), s.loss, re((v) => (s.loss = v)), S.loss)),
        field(S.eta, cell(() => s.eta, (v) => { s.eta = v; }, S.eta)),
        field(S.steps, sel(nums(0, 2), s.steps, re((v) => (s.steps = +v)), S.steps)));
      const gx = H('input', { type: 'checkbox', checked: s.gx ? '' : null });
      gx.addEventListener('change', () => { s.gx = gx.checked; keep(); });
      arch.append(H('label', { class: 'cn-cf check' }, gx, MC.fig.rich(S.gx)));
      // форма: размер карты по формуле и пределы
      const info = H('div', { class: 'cn-shape tr-note-small' });
      if (d) {
        const lim = [['map', d.F * d.Ho * d.Wo, A.LIM.map], ['ker', d.F * d.C * d.k * d.k, A.LIM.ker], ['flat', d.flat, A.LIM.flat], ['w', d.flat * d.nO, A.LIM.w]];
        info.append(H('span', null, S.shape + ': ' + A.archShort(specOf(s))), H('span', null, 'H: ' + S.size(s.H, s.pad, s.k, s.stride, d.Ho) + ', W: ' + S.size(s.W, s.pad, s.k, s.stride, d.Wo)),
          ...lim.map(([k, n, m]) => H('span', { class: n > m ? 'bad' : '' }, S.limits[k] + ': ' + S.lim(n, m))));
      } else info.append(H('span', { class: 'bad' }, S.badShape));
      // числа
      const grid = (M, label, onPreset) => {
        const g = H('div', { class: 'nn-grid', role: 'group', 'aria-label': label }, H('span', { class: 'tr-label' }, label),
          H('div', { class: 'nn-mat', style: 'grid-template-columns: repeat(' + M[0].length + ', auto)' }, M.flatMap((row, i) => row.map((_, j) => cell(() => M[i][j], (v) => { M[i][j] = v; }, label + ' ' + (i + 1) + ',' + (j + 1))))));
        if (onPreset) {
          const ps = sel([['', S.preset]].concat(Object.keys(PRESETS[s.k]).map((k) => [k, S.presets[k]])), '', (v) => { if (v) { onPreset(v); keep(); render(); } }, S.preset);
          g.append(ps);
        }
        return g;
      };
      const vec = (v, label) => H('div', { class: 'nn-grid', role: 'group', 'aria-label': label }, H('span', { class: 'tr-label' }, label),
        H('div', { class: 'nn-mat', style: 'grid-template-columns: auto' }, v.map((_, i) => cell(() => v[i], (x) => { v[i] = x; }, label + ' ' + (i + 1)))));
      const numsBox = H('div', { class: 'nn-nums' });
      s.x.forEach((ch, c) => numsBox.append(grid(ch, S.X(c + 1, s.C))));
      s.K.forEach((kf, f) => kf.forEach((kc, c) => numsBox.append(grid(kc, S.K(f + 1, c + 1, s.F, s.C), (name) => { s.K[f][c] = PRESETS[s.k][name].map((r) => r.slice()); }))));
      numsBox.append(vec(s.b, S.b));
      if (d) numsBox.append(grid(s.Wm, S.W), vec(s.c, S.c));
      numsBox.append(vec(s.y, S.y));
      const rand = MC.ui.button(S.random, { small: true, icon: 'reset' });
      rand.addEventListener('click', () => { randomGood(s, lang); keep(); render(); });
      const add = MC.ui.button(S.add, { primary: true, icon: 'plus' });
      add.addEventListener('click', submit);
      body.replaceChildren(arch, info, H('h4', { class: 'nn-custom-h' }, S.nums), numsBox, H('div', { class: 'nn-custom-btns' }, rand, add), msg);
    }
    function problems() {
      const errs = [];
      const d = dimsOf(s);
      if (!d) errs.push(S.badShape);
      else {
        if (d.F * d.Ho * d.Wo > A.LIM.map) errs.push(S.over(S.limits.map, d.F * d.Ho * d.Wo, A.LIM.map));
        if (d.F * d.C * d.k * d.k > A.LIM.ker) errs.push(S.over(S.limits.ker, d.F * d.C * d.k * d.k, A.LIM.ker));
        if (d.flat > A.LIM.flat) errs.push(S.over(S.limits.flat, d.flat, A.LIM.flat));
        if (d.flat * d.nO > A.LIM.w) errs.push(S.over(S.limits.w, d.flat * d.nO, A.LIM.w));
        if (d.pool && (d.Ho < 2 || d.Wo < 2)) errs.push(S.poolSmall);
      }
      if (s.out === 'softmax' && (s.loss !== 'ce' || s.nO < 2)) errs.push(S.needSoft);
      if (s.loss === 'ce' && (s.out !== 'softmax' || !s.y.every((v) => v === 0 || v === 1) || s.y.reduce((a, v) => a + v, 0) !== 1)) errs.push(S.needCe);
      if (s.loss === 'bce' && (s.out !== 'sig' || !s.y.every((v) => v >= 0 && v <= 1))) errs.push(S.needBce);
      if (s.loss === 'mse' && s.out === 'softmax') errs.push(S.needMse);
      if (s.gx && s.C * s.H * s.W > A.LIM.gx) errs.push(S.gxBig);
      body.querySelectorAll('input.nn-num.bad').forEach((i) => errs.push(S.badNum(i.value)));
      return errs;
    }
    function submit() {
      const errs = problems();
      let r = null;
      if (!errs.length) {
        const spec = JSON.parse(JSON.stringify(specOf(s)));
        const short = A.archShort(spec);
        r = G.validate({ kind: 'cnn', level: 2, title: S.name(short), story: S.story(short), idea: S.idea, cnn: spec }, lang, { source: 'custom' });
        if (!r.ok) errs.push(...r.errors);
      }
      if (errs.length) {
        msg.className = 'nn-custom-msg tr-msg bad';
        msg.replaceChildren(H('b', null, S.bad), H('ul', null, errs.map((e) => H('li', null, e))));
        return;
      }
      msg.className = 'nn-custom-msg tr-msg ok';
      msg.replaceChildren(H('span', null, S.added));
      ctx.add([r.problem]);
    }
    el.addEventListener('toggle', () => { if (el.open && !body.childNodes.length) render(); });
    return el;
  }

  MC.cnnCustom = { panel, STR, PRESETS, shape, randomize, randomGood, dimsOf, specOf, DEF };

  // ---- настройка общего интерфейса тренажёра (trainers/backprop/app.js) ----
  const UI = {
    ru: {
      wishesPh: 'Например: картинка 5×5 и ядро 3×3 с шагом 2, два фильтра, max-пулинг, softmax на три класса, градиент по входу…',
      wishChips: ['детектор вертикального края', 'нулевой отступ', 'max-пулинг с перекрытием', 'два канала входа', 'softmax на три класса', 'градиент по входу'],
      backupBad: 'Это не файл тренажёра свёрточной сети.',
      pr: {
        docTitle: 'Тренажёр «Свёрточная сеть»',
        memo: [
          'Свёртка (как в библиотеках — без переворота ядра): $z_{f,ij} = \\sum_c\\sum_{u,v} k_{f,c,uv}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p} + b_f$; размер карты $\\lfloor (H + 2p - k)/s\\rfloor + 1$.',
          'Дальше $a = \\varphi(z)$, пулинг 2×2 (max или среднее), выпрямление по строкам, карта за картой, в $\\mathbf h$; выход $\\mathbf o = W\\mathbf h + \\mathbf c$; для линейного выхода с $\\tfrac12(\\hat y - y)^2$, сигмоиды с BCE и softmax с CE $\\boldsymbol\\delta^{\\circ} = \\hat{\\mathbf y} - \\mathbf y$.',
          'Назад: $\\partial L/\\partial\\mathbf h = W^{\\mathsf T}\\boldsymbol\\delta^{\\circ}$ → в форму карты; max-пулинг отдаёт градиент победителю окна, среднее — каждой клетке $\\tfrac14$; $\\delta = \\partial L/\\partial a\\cdot\\varphi\'(z)$.',
          'Градиент ядра — сумма по всем окнам: $\\partial L/\\partial k_{uv} = \\sum_{i,j}\\delta_{ij}\\,x_{\\ldots}$ ($X\\star\\Delta$), $\\partial L/\\partial b = \\sum\\delta$; по входу — полная свёртка $\\Delta$ с перевёрнутым ядром. Обновление: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$.'],
      },
    },
    en: {
      wishesPh: 'For example: a 5×5 picture and a 3×3 kernel with stride 2, two filters, max pooling, softmax over three classes, the input gradient…',
      wishChips: ['a vertical edge detector', 'zero padding', 'overlapping max pooling', 'two input channels', 'softmax over three classes', 'the input gradient'],
      backupBad: 'This is not a convolutional network practice file.',
      pr: {
        docTitle: 'Practice “Convolutional network”',
        memo: [
          'Convolution (as in libraries — the kernel is not flipped): $z_{f,ij} = \\sum_c\\sum_{u,v} k_{f,c,uv}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p} + b_f$; the map size is $\\lfloor (H + 2p - k)/s\\rfloor + 1$.',
          'Then $a = \\varphi(z)$, 2×2 pooling (max or average), flattening row by row, map after map, into $\\mathbf h$; the output $\\mathbf o = W\\mathbf h + \\mathbf c$; for a linear output with $\\tfrac12(\\hat y - y)^2$, a sigmoid with BCE and softmax with CE $\\boldsymbol\\delta^{\\circ} = \\hat{\\mathbf y} - \\mathbf y$.',
          'Backwards: $\\partial L/\\partial\\mathbf h = W^{\\mathsf T}\\boldsymbol\\delta^{\\circ}$ → into the shape of the map; max pooling gives the gradient to the winner of the window, average gives $\\tfrac14$ to every cell; $\\delta = \\partial L/\\partial a\\cdot\\varphi\'(z)$.',
          'The kernel gradient is a sum over all windows: $\\partial L/\\partial k_{uv} = \\sum_{i,j}\\delta_{ij}\\,x_{\\ldots}$ ($X\\star\\Delta$), $\\partial L/\\partial b = \\sum\\delta$; for the input — the full convolution of $\\Delta$ with the flipped kernel. Update: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$.'],
      },
    },
    uz: {
      wishesPh: 'Masalan: 5×5 rasm va 2 qadamli 3×3 yadro, ikki filtr, max-puling, uch sinfga softmax, kirish bo‘yicha gradiyent…',
      wishChips: ['vertikal chegara detektori', 'nol bilan to‘ldirish', 'ustma-ust max-puling', 'ikki kirish kanali', 'uch sinfga softmax', 'kirish bo‘yicha gradiyent'],
      backupBad: 'Bu svyortkali tarmoq mashqining fayli emas.',
      pr: {
        docTitle: '«Svyortkali tarmoq» mashqi',
        memo: [
          'Svyortka (kutubxonalardagidek — yadro aylantirilmaydi): $z_{f,ij} = \\sum_c\\sum_{u,v} k_{f,c,uv}\\,x_{c,\\,s(i-1)+u-p,\\ s(j-1)+v-p} + b_f$; xarita o‘lchami $\\lfloor (H + 2p - k)/s\\rfloor + 1$.',
          'Keyin $a = \\varphi(z)$, 2×2 puling (max yoki o‘rtacha), satrma-satr, xarita ketidan xarita $\\mathbf h$ ga tekislash; chiqish $\\mathbf o = W\\mathbf h + \\mathbf c$; $\\tfrac12(\\hat y - y)^2$ bilan chiziqli chiqish, BCE bilan sigmoida va CE bilan softmax uchun $\\boldsymbol\\delta^{\\circ} = \\hat{\\mathbf y} - \\mathbf y$.',
          'Orqaga: $\\partial L/\\partial\\mathbf h = W^{\\mathsf T}\\boldsymbol\\delta^{\\circ}$ → xarita shakliga; max-puling gradiyentni oyna g‘olibiga beradi, o‘rtacha — har katakka $\\tfrac14$; $\\delta = \\partial L/\\partial a\\cdot\\varphi\'(z)$.',
          'Yadro gradiyenti — barcha oynalar bo‘yicha yig‘indi: $\\partial L/\\partial k_{uv} = \\sum_{i,j}\\delta_{ij}\\,x_{\\ldots}$ ($X\\star\\Delta$), $\\partial L/\\partial b = \\sum\\delta$; kirish bo‘yicha — $\\Delta$ ning aylantirilgan yadro bilan to‘liq svyortkasi. Yangilash: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$.'],
      },
    },
  };
  MC.trainerConf = {
    core: MC.cnnTrainer._pure,
    views: MC.cnnViews,
    store: 'cnn-trainer',
    host: 'cn',
    lessons: ['8.1', '8.3'],
    file: 'cnn-',
    ui: UI,
    // под шагами: 3D-модель сети (MC.cnn3D) и лист «Полная расшифровка» (MC.nnSheet) с рисунком свёрточной сети
    cardExtra: (p, ctx) => {
      // 3D-модель, ссылка «Тест CNN» (ядра задачи на своём изображении), полная расшифровка
      const parts = [
        MC.cnn3D && MC.cnn3D.mount(p, ctx),
        MC.cnnTest && MC.cnnTest.cardLink(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.cnnViews })),
      ].filter(Boolean);
      if (parts.length < 2) return parts[0] || null;
      return {
        el: MC.h('div', { class: 'nn-extra' }, parts.map((x) => x.el)),
        update: (key) => parts.forEach((x) => x.update && x.update(key)),
        destroy: () => parts.forEach((x) => x.destroy && x.destroy()),
      };
    },
    orderExtra: (ctx) => panel(ctx),
  };
})(typeof window !== 'undefined' ? window : globalThis);
