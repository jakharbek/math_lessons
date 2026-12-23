/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» — «Своя сеть» (MC.rnnCustom) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js; здесь — ядро MC.rnnTrainer._pure, рисунок MC.rnnViews, ключ хранения
 * mc:rnn-trainer[:язык], разделы #rn-order и #rn-solve, блоки под шагами задачи (3D-модель, ссылка на лабораторию, разбор
 * по шагам, полная расшифровка, «Что по чему») и «Своя сеть» под заказом.
 *
 * «Своя сеть»: ячейка (простая, LSTM или GRU), длина последовательности, размеры входа, состояния и ответа, активация, выход, потери, ответ в конце или на
 * каждом шаге, порог обрезки, η, шагов обучения; числа — вручную, готовой памятью W (угасает, хранит, взрывается, поворот) или
 * «Случайные числа»; у LSTM и GRU — по три таблицы на каждый вентиль и готовые вентили (хранит, забывает…). «Добавить задачу» проверяет сеть так же, как задачу от ИИ (validate).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const A = MC.nnArch.rnn;
  const { CELL, GATE, PAIR } = MC.gated;
  const STR = {
    ru: {
      title: 'Своя сеть', sub: 'Соберите рекуррентную сеть и последовательность сами — тренажёр сделает из них задачу со всеми шагами и полной расшифровкой.',
      T: 'Шагов времени $T$', nI: 'Размер входа', nH: 'Размер состояния', nO: 'Размер ответа', act: 'Активация', out: 'Выход', loss: 'Потери', mode: 'Ответ сети', clip: 'Порог обрезки $\\tau$ (0 — нет)', eta: 'Темп обучения η', steps: 'Шагов обучения',
      modes: { last: 'после последнего шага', all: 'на каждом шаге' }, outs: { id: 'линейный', sig: 'сигмоида', softmax: 'softmax' }, acts: { tanh: 'tanh', sig: 'сигмоида', relu: 'ReLU' },
      losses: { mse: 'квадратичные ½Σ(ŷ − y)²', bce: 'перекрёстная энтропия (сигмоида)', ce: 'перекрёстная энтропия (softmax)' },
      shape: 'Форма', par: (n, m) => 'параметров: ' + n + ' из ' + m, nums: 'Числа задачи', x: 'Входы x, строка — шаг времени', h0: 'Начальное состояние h₀', U: 'Веса входа U', W: 'Веса памяти W', b: 'Сдвиги b', V: 'Веса выхода V', c: 'Сдвиги c', y: 'Верные ответы y',
      preset: 'Готовая память:', presets: { fade: 'угасает (0,5)', keep: 'хранит (1)', boom: 'взрывается (1,5)', rot: 'поворот', zero: 'нет памяти (0)' },
      random: 'Случайные числа', add: 'Добавить задачу', added: 'Задача добавлена в список.', bad: 'Сеть не подходит:', badNum: (s) => 'не число: «' + s + '»',
      over: (n, m) => 'параметров ' + n + ', а можно не больше ' + m, needSoft: 'softmax на выходе — только с перекрёстной энтропией (softmax) и хотя бы двумя ответами',
      needCe: 'перекрёстной энтропии (softmax) нужен выход softmax, а каждый ответ y — одна 1, остальные 0', needBce: 'перекрёстной энтропии (сигмоида) нужен выход «сигмоида», а y — от 0 до 1', needMse: 'квадратичные потери — с линейным выходом или сигмоидой',
      kind: 'Ячейка', kinds: { rnn: 'простая (Элмана)', lstm: 'LSTM', gru: 'GRU' }, c0: 'Начальная память c₀', by: 'Сдвиги выхода bʸ', gU: 'веса входа U', gW: 'веса состояния W', gb: 'сдвиги b',
      gpre: 'Готовые вентили:', gpres: { lstm: { keep: 'память хранится', forget: 'память стирается', half: 'всё полуоткрыто', hide: 'память скрыта' }, gru: { keep: 'состояние хранится', renew: 'состояние заменяется', half: 'всё полуоткрыто', reset: 'прошлое сброшено' } },
      gidea: 'Своя сеть с вентилями: сколько забыть, сколько записать и что показать — по числам каждого момента.',
      name: (s) => 'Своя сеть ' + s, story: (s) => 'Рекуррентная сеть ' + s + '. Числа задали вы.', idea: 'Своя сеть: те же шаги — ячейка по времени, ответ, потери, обратный проход во времени, обновление и проверка.',
    },
    en: {
      title: 'Your own network', sub: 'Build a recurrent network and a sequence yourself — the trainer turns them into a problem with all the steps and the full decoding.',
      T: 'Time steps $T$', nI: 'Input size', nH: 'State size', nO: 'Answer size', act: 'Activation', out: 'Output', loss: 'Loss', mode: 'The answer', clip: 'Clipping threshold $\\tau$ (0 — none)', eta: 'Learning rate η', steps: 'Training steps',
      modes: { last: 'after the last step', all: 'at every step' }, outs: { id: 'linear', sig: 'sigmoid', softmax: 'softmax' }, acts: { tanh: 'tanh', sig: 'sigmoid', relu: 'ReLU' },
      losses: { mse: 'squared ½Σ(ŷ − y)²', bce: 'cross-entropy (sigmoid)', ce: 'cross-entropy (softmax)' },
      shape: 'Shape', par: (n, m) => 'parameters: ' + n + ' of ' + m, nums: 'The numbers', x: 'Inputs x, a row is a time step', h0: 'Initial state h₀', U: 'Input weights U', W: 'Memory weights W', b: 'Biases b', V: 'Output weights V', c: 'Biases c', y: 'Correct answers y',
      preset: 'Ready memory:', presets: { fade: 'fades (0.5)', keep: 'keeps (1)', boom: 'explodes (1.5)', rot: 'rotation', zero: 'no memory (0)' },
      random: 'Random numbers', add: 'Add the problem', added: 'The problem is added to the list.', bad: 'The network does not fit:', badNum: (s) => 'not a number: “' + s + '”',
      over: (n, m) => n + ' parameters, but at most ' + m + ' are allowed', needSoft: 'a softmax output goes only with cross-entropy (softmax) and at least two answers',
      needCe: 'cross-entropy (softmax) needs a softmax output, and every answer y must have one 1 and the rest 0', needBce: 'cross-entropy (sigmoid) needs a sigmoid output and y from 0 to 1', needMse: 'the squared loss goes with a linear or sigmoid output',
      kind: 'Cell', kinds: { rnn: 'simple (Elman)', lstm: 'LSTM', gru: 'GRU' }, c0: 'Initial memory c₀', by: 'Output biases bʸ', gU: 'input weights U', gW: 'state weights W', gb: 'biases b',
      gpre: 'Ready gates:', gpres: { lstm: { keep: 'the memory is kept', forget: 'the memory is erased', half: 'everything is half open', hide: 'the memory is hidden' }, gru: { keep: 'the state is kept', renew: 'the state is replaced', half: 'everything is half open', reset: 'the past is reset' } },
      gidea: 'Your own gated network: how much to forget, how much to write and what to show — by the numbers of every moment.',
      name: (s) => 'Your network ' + s, story: (s) => 'A recurrent network ' + s + '. You chose the numbers.', idea: 'Your own network: the same steps — the cell over time, the answer, the loss, backpropagation through time, update and check.',
    },
    uz: {
      title: 'O‘z tarmog‘ingiz', sub: 'Rekurrent tarmoq va ketma-ketlikni o‘zingiz tuzing — trenajyor ulardan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.',
      T: 'Vaqt qadamlari $T$', nI: 'Kirish o‘lchami', nH: 'Holat o‘lchami', nO: 'Javob o‘lchami', act: 'Aktivatsiya', out: 'Chiqish', loss: 'Yo‘qotish', mode: 'Tarmoq javobi', clip: 'Qirqish chegarasi $\\tau$ (0 — yo‘q)', eta: 'O‘rganish tezligi η', steps: 'O‘qitish qadamlari',
      modes: { last: 'oxirgi qadamdan keyin', all: 'har qadamda' }, outs: { id: 'chiziqli', sig: 'sigmoida', softmax: 'softmax' }, acts: { tanh: 'tanh', sig: 'sigmoida', relu: 'ReLU' },
      losses: { mse: 'kvadratik ½Σ(ŷ − y)²', bce: 'kross-entropiya (sigmoida)', ce: 'kross-entropiya (softmax)' },
      shape: 'Shakl', par: (n, m) => 'parametrlar: ' + m + ' tadan ' + n, nums: 'Masala sonlari', x: 'Kirishlar x, satr — vaqt qadami', h0: 'Boshlang‘ich holat h₀', U: 'Kirish vaznlari U', W: 'Xotira vaznlari W', b: 'Siljishlar b', V: 'Chiqish vaznlari V', c: 'Siljishlar c', y: 'To‘g‘ri javoblar y',
      preset: 'Tayyor xotira:', presets: { fade: 'so‘nadi (0,5)', keep: 'saqlaydi (1)', boom: 'portlaydi (1,5)', rot: 'burish', zero: 'xotirasiz (0)' },
      random: 'Tasodifiy sonlar', add: 'Masalani qo‘shish', added: 'Masala ro‘yxatga qo‘shildi.', bad: 'Tarmoq mos emas:', badNum: (s) => 'son emas: «' + s + '»',
      over: (n, m) => 'parametrlar ' + n + ' ta, ko‘pi bilan ' + m + ' ta mumkin', needSoft: 'chiqishdagi softmax faqat kross-entropiya (softmax) bilan va kamida ikki javob bilan',
      needCe: 'kross-entropiyaga (softmax) softmax chiqish kerak, har bir y javob esa — bitta 1, qolganlari 0', needBce: 'kross-entropiyaga (sigmoida) sigmoida chiqish kerak, y — 0 dan 1 gacha', needMse: 'kvadratik yo‘qotish — chiziqli yoki sigmoida chiqish bilan',
      kind: 'Yacheyka', kinds: { rnn: 'oddiy (Elman)', lstm: 'LSTM', gru: 'GRU' }, c0: 'Boshlang‘ich xotira c₀', by: 'Chiqish siljishlari bʸ', gU: 'kirish vaznlari U', gW: 'holat vaznlari W', gb: 'siljishlar b',
      gpre: 'Tayyor ventillar:', gpres: { lstm: { keep: 'xotira saqlanadi', forget: 'xotira o‘chiriladi', half: 'hammasi yarim ochiq', hide: 'xotira yashirin' }, gru: { keep: 'holat saqlanadi', renew: 'holat almashtiriladi', half: 'hammasi yarim ochiq', reset: 'o‘tmish tashlangan' } },
      gidea: 'Ventilli o‘z tarmog‘ingiz: qancha unutish, qancha yozish va nimani ko‘rsatish — har bir vaqt sonlarida.',
      name: (s) => 'O‘z tarmog‘ingiz ' + s, story: (s) => 'Rekurrent tarmoq ' + s + '. Sonlarni siz tanladingiz.', idea: 'O‘z tarmog‘ingiz: o‘sha qadamlar — vaqt bo‘ylab yacheyka, javob, yo‘qotish, vaqt bo‘ylab teskari o‘tish, yangilash va tekshiruv.',
    },
  };
  /** Готовая память W размера n×n. */
  const PRESETS = {
    fade: (n) => eye(n, 0.5), keep: (n) => eye(n, 1), boom: (n) => eye(n, 1.5), zero: (n) => eye(n, 0),
    rot: (n) => (n === 1 ? [[-1]] : n === 2 ? [[0, -1], [1, 0]] : [[0, 0, 1], [1, 0, 0], [0, 1, 0]]),
  };
  function eye(n, k) { return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_x, j) => (i === j ? k : 0))); }
  /** Готовые вентили: только сдвиги b — они решают, открыт вентиль или закрыт, пока сумма невелика. */
  const GATE_PRESETS = {
    lstm: { keep: { f: 3, i: -2, o: 2 }, forget: { f: -3, i: 2, o: 2 }, half: { f: 0, i: 0, o: 0 }, hide: { f: 2, i: 1, o: -3 } },
    gru: { keep: { z: -3, r: 1 }, renew: { z: 3, r: 1 }, half: { z: 0, r: 0 }, reset: { z: 1, r: -3 } },
  };
  const DEF = { kind: 'rnn', T: 3, nI: 1, nH: 2, nO: 1, act: 'tanh', out: 'id', loss: 'mse', mode: 'last', clip: 0, eta: 0.1, steps: 1 };
  const rnd = (v) => v[Math.floor(Math.random() * v.length)];
  const keepA = (a, n, f) => Array.from({ length: n }, (_, i) => (a && a[i] != null ? a[i] : f(i)));
  const keepM = (M, r, c, f) => keepA(M, r, () => []).map((row, i) => keepA(row, c, (j) => f(i, j)));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v | 0));
  /** Места под числа по размерам сети; прежние числа сохраняются. */
  const archOf = (s) => MC.nnArch[s.kind] || A;
  function shape(s) {
    if (!['rnn', 'lstm', 'gru'].includes(s.kind)) s.kind = 'rnn';
    const L = archOf(s).LIM;
    s.T = clamp(s.T, L.T[0], L.T[1]);
    s.nI = clamp(s.nI, 1, L.nI);
    s.nH = clamp(s.nH, 1, L.nH);
    s.nO = clamp(s.nO, 1, L.nO);
    s.x = keepM(s.x, s.T, s.nI, (t, j) => [1, 0.5, -1, 2][(t + j) % 4]);
    s.h0 = keepA(s.h0, s.nH, () => 0);
    s.U = keepM(s.U, s.nH, s.nI, (i, j) => (i === j ? 0.5 : -0.5));
    s.W = keepM(s.W, s.nH, s.nH, (i, j) => (i === j ? 0.8 : 0.2));
    s.b = keepA(s.b, s.nH, () => 0);
    s.V = keepM(s.V, s.nO, s.nH, (i, j) => ((i + j) % 2 ? -0.5 : 1));
    s.c = keepA(s.c, s.nO, () => 0);
    s.y = keepM(s.y, s.mode === 'all' ? s.T : 1, s.nO, (t, i) => (i === 0 ? 1 : 0));
    if (s.kind !== 'rnn') {
      // у ячеек с вентилями выход и потери — всегда парой, при которой δ = ŷ − y
      s.loss = PAIR[s.out];
      if (s.loss === 'ce' && s.nO < 2) return shape(Object.assign(s, { nO: 2 }));
      const hot = (r) => r.every((v) => v === 0 || v === 1) && r.reduce((a, v) => a + v, 0) === 1;
      if (s.loss === 'ce') s.y = s.y.map((r) => (hot(r) ? r : r.map((_, i) => (i ? 0 : 1))));
      if (s.loss === 'bce') s.y = s.y.map((r) => r.map((v) => Math.min(1, Math.max(0, v))));
      s.c0 = keepA(s.c0, s.nH, () => 0);
      s.cells = s.cells || {};
      const g = (s.cells[s.kind] = s.cells[s.kind] || {});
      const C = CELL[s.kind];
      C.gates.forEach((k, n) => {
        const q = (g[k] = g[k] || {});
        q.U = keepM(q.U, s.nH, s.nI, (i, j) => (k === C.cand ? (i === j ? 1 : -0.5) : [0.5, 1, -0.5][(n + i + j) % 3]));
        q.W = keepM(q.W, s.nH, s.nH, (i, j) => (i === j ? 0.5 : 0.2));
        q.b = keepA(q.b, s.nH, () => (k === 'f' ? 1 : 0));
      });
    }
    return s;
  }
  const specOf = (s) => (s.kind !== 'rnn' ? Object.assign({ x: s.x, h0: s.h0 }, CELL[s.kind].mem ? { c0: s.c0 } : {}, { gates: s.cells[s.kind], V: s.V, by: s.c, y: s.y, out: s.out, loss: s.loss, mode: s.mode, clip: s.clip, eta: s.eta, steps: s.steps }) : { x: s.x, h0: s.h0, U: s.U, W: s.W, b: s.b, V: s.V, c: s.c, y: s.y, act: s.act, out: s.out, loss: s.loss, mode: s.mode, clip: s.clip, eta: s.eta, steps: s.steps });
  function randomize(s) {
    const M = (r, c, v) => Array.from({ length: r }, () => Array.from({ length: c }, () => rnd(v)));
    const w = [-1, -0.8, -0.5, 0.2, 0.5, 0.8, 1];
    s.x = M(s.T, s.nI, [-1, 0, 0.5, 1, 2]);
    s.h0 = s.h0.map(() => 0);
    s.U = M(s.nH, s.nI, w);
    s.W = M(s.nH, s.nH, w);
    s.b = M(1, s.nH, [0, 0, 0.1, -0.1])[0];
    s.V = M(s.nO, s.nH, w);
    s.c = M(1, s.nO, [0, 0, 0.2])[0];
    if (s.kind !== 'rnn') {
      s.c0 = s.c0.map(() => 0);
      const C = CELL[s.kind];
      C.gates.forEach((k) => (s.cells[s.kind][k] = { U: M(s.nH, s.nI, w), W: M(s.nH, s.nH, w), b: M(1, s.nH, k === C.cand ? [0, 0, 0.1, -0.1] : [0, 0.5, 1, -0.5, -1])[0] }));
    }
    s.y = s.y.map(() => {
      const k = Math.floor(Math.random() * s.nO);
      return Array.from({ length: s.nO }, (_, i) => (s.loss === 'ce' ? (i === k ? 1 : 0) : s.loss === 'bce' ? rnd([0, 1]) : rnd(s.out === 'sig' ? [0, 1] : [-1, 0.5, 1, 2])));
    });
    return s;
  }
  const problemOf = (s, lang, S) => {
    const spec = JSON.parse(JSON.stringify(specOf(s)));
    const short = (s.kind === 'rnn' ? '' : s.kind.toUpperCase() + ' ') + archOf(s).archShort(spec);
    return MC.rnnTrainer._pure.validate({ kind: s.kind, level: 2, title: S.name(short), story: S.story(short), idea: s.kind === 'rnn' ? S.idea : S.gidea, [s.kind]: spec }, lang, { source: 'custom' });
  };
  /** Случайные числа, которые проходят проверку тренажёра (до 80 попыток). */
  function randomGood(s, lang) {
    for (let k = 0; k < 80; k++) if (problemOf(randomize(s), lang || 'ru', STR[lang] || STR.ru).ok) return true;
    return false;
  }
  /** Что не так с настройками — на языке ученика. */
  function problems(s, S) {
    const e = [];
    const hot = s.y.every((r) => r.every((v) => v === 0 || v === 1) && r.reduce((a, v) => a + v, 0) === 1);
    const L = archOf(s).LIM;
    const n = archOf(s).dims(specOf(s)).nPar;
    if (n > L.par) e.push(S.over(n, L.par));
    if (s.out === 'softmax' && (s.loss !== 'ce' || s.nO < 2)) e.push(S.needSoft);
    if (s.loss === 'ce' && (s.out !== 'softmax' || !hot)) e.push(S.needCe);
    if (s.loss === 'bce' && (s.out !== 'sig' || !s.y.every((r) => r.every((v) => v >= 0 && v <= 1)))) e.push(S.needBce);
    if (s.loss === 'mse' && s.out === 'softmax') e.push(S.needMse);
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
    const S = STR[lang] || STR.ru;
    const s = shape(Object.assign({}, DEF, MC.storage.get('rnn-custom', null) || {}));
    const el = H('details', { class: 'nn-custom tr-card cn-custom rn-custom' });
    const body = H('div', { class: 'nn-custom-in' });
    el.append(H('summary', { class: 'nn-custom-sum' }, H('b', null, S.title), H('span', { class: 'tr-note-small' }, ' — ' + S.sub)), body);
    const msg = H('div', { class: 'nn-custom-msg', 'aria-live': 'polite' });
    const keep = () => MC.storage.set('rnn-custom', s);
    const sel = (opts, cur, on, label) => {
      const e = H('select', { class: 'nn-select', 'aria-label': label.replace(/\$/g, '') }, opts.map(([v, t]) => H('option', { value: String(v), selected: String(v) === String(cur) ? '' : null }, t)));
      e.addEventListener('change', () => on(e.value));
      return e;
    };
    const cell = (get, set, label) => {
      const i = H('input', { class: 'nn-num', inputmode: 'decimal', value: showNum(get(), lang), 'aria-label': label.replace(/\$/g, ''), size: '5' });
      i.addEventListener('input', () => {
        const v = parseNum(i.value);
        i.classList.toggle('bad', !Number.isFinite(v));
        if (Number.isFinite(v)) { set(v); keep(); }
      });
      return i;
    };
    const field = (label, ctl) => H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, MC.fig.rich(label)), ctl);
    const re = (fn) => (v) => { fn(v); shape(s); keep(); render(); };
    const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => [a + k, String(a + k)]);
    const names = (keys, m) => keys.map((k) => [k, m[k]]);
    function render() {
      const Ar = archOf(s);
      const L = Ar.LIM;
      const gated = s.kind !== 'rnn';
      const arch = H('div', { class: 'cn-arch' },
        field(S.kind, sel(names(['rnn', 'lstm', 'gru'], S.kinds), s.kind, re((v) => (s.kind = v)), S.kind)),
        field(S.T, sel(nums(...L.T), s.T, re((v) => (s.T = +v)), S.T)),
        field(S.nI, sel(nums(1, L.nI), s.nI, re((v) => (s.nI = +v)), S.nI)),
        field(S.nH, sel(nums(1, L.nH), s.nH, re((v) => (s.nH = +v)), S.nH)),
        field(S.nO, sel(nums(1, L.nO), s.nO, re((v) => (s.nO = +v)), S.nO)),
        gated ? null : field(S.act, sel(names(A.ACTS, S.acts), s.act, re((v) => (s.act = v)), S.act)),
        field(S.mode, sel(names(A.YMODES, S.modes), s.mode, re((v) => (s.mode = v)), S.mode)),
        field(S.out, sel(names(A.OUTS, S.outs), s.out, re((v) => {
          s.out = v;
          if (v === 'softmax') { s.loss = 'ce'; if (s.nO < 2) s.nO = 2; shape(s); s.y = s.y.map((r) => r.map((_, i) => (i === 0 ? 1 : 0))); }
          else if (v === 'id' || s.loss === 'ce') s.loss = 'mse';
        }), S.out)),
        gated ? null : field(S.loss, sel(names(A.LOSSES, S.losses), s.loss, re((v) => (s.loss = v)), S.loss)),
        field(S.clip, cell(() => s.clip, (v) => { s.clip = Math.max(0, v); }, S.clip)),
        field(S.eta, cell(() => s.eta, (v) => { s.eta = v; }, S.eta)),
        field(S.steps, sel(nums(0, 2), s.steps, re((v) => (s.steps = +v)), S.steps)));
      const n = Ar.dims(specOf(s)).nPar;
      const info = H('div', { class: 'cn-shape tr-note-small' }, H('span', null, S.shape + ': ' + (gated ? s.kind.toUpperCase() + ' ' : '') + Ar.archShort(specOf(s))), H('span', { class: n > L.par ? 'bad' : '' }, S.par(n, L.par)));
      const grid = (M, label, preset) => {
        const g = H('div', { class: 'nn-grid', role: 'group', 'aria-label': label }, H('span', { class: 'tr-label' }, label),
          H('div', { class: 'nn-mat', style: 'grid-template-columns: repeat(' + M[0].length + ', auto)' }, M.flatMap((row, i) => row.map((_, j) => cell(() => M[i][j], (v) => { M[i][j] = v; }, label + ' ' + (i + 1) + ',' + (j + 1))))));
        if (preset) g.append(sel([['', S.preset]].concat(names(Object.keys(PRESETS), S.presets)), '', (v) => { if (v) { s.W = PRESETS[v](s.nH); keep(); render(); } }, S.preset));
        return g;
      };
      const vec = (v, label) => H('div', { class: 'nn-grid', role: 'group', 'aria-label': label }, H('span', { class: 'tr-label' }, label),
        H('div', { class: 'nn-mat', style: 'grid-template-columns: auto' }, v.map((_, i) => cell(() => v[i], (x) => { v[i] = x; }, label + ' ' + (i + 1)))));
      const gateRow = (k) => {
        const q = s.cells[s.kind][k];
        const [nm, what] = GATE[s.kind][lang in STR ? lang : 'ru'][k];
        return H('fieldset', { class: 'gr-cust' }, H('legend', null, H('b', null, nm), ' — ' + what), H('div', { class: 'nn-nums' }, grid(q.U, S.gU), grid(q.W, S.gW), vec(q.b, S.gb)));
      };
      const gsel = gated && sel([['', S.gpre]].concat(Object.entries(S.gpres[s.kind])), '', (v) => {
        if (!v) return;
        Object.entries(GATE_PRESETS[s.kind][v]).forEach(([k, b]) => { s.cells[s.kind][k].b = Array(s.nH).fill(b); });
        keep();
        render();
      }, S.gpre);
      const box = gated ? H('div', null, H('div', { class: 'nn-nums' }, grid(s.x, S.x), vec(s.h0, S.h0), CELL[s.kind].mem ? vec(s.c0, S.c0) : null, grid(s.V, S.V), vec(s.c, S.by), grid(s.y, S.y)), H('div', { class: 'gr-cust-pre' }, gsel), CELL[s.kind].gates.map(gateRow))
        : H('div', { class: 'nn-nums' }, grid(s.x, S.x), vec(s.h0, S.h0), grid(s.U, S.U), grid(s.W, S.W, true), vec(s.b, S.b), grid(s.V, S.V), vec(s.c, S.c), grid(s.y, S.y));
      const rand = MC.ui.button(S.random, { small: true, icon: 'reset' });
      rand.addEventListener('click', () => { randomGood(s, lang); keep(); render(); });
      const add = MC.ui.button(S.add, { primary: true, icon: 'plus' });
      add.addEventListener('click', submit);
      body.replaceChildren(arch, info, H('h4', { class: 'nn-custom-h' }, S.nums), box, H('div', { class: 'nn-custom-btns' }, rand, add), msg);
    }
    function submit() {
      const errs = problems(s, S);
      body.querySelectorAll('input.nn-num.bad').forEach((i) => errs.push(S.badNum(i.value)));
      const r = errs.length ? null : problemOf(s, lang, S);
      if (r && !r.ok) errs.push(...r.errors);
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
  MC.rnnCustom = { panel, STR, PRESETS, GATE_PRESETS, DEF, shape, specOf, randomize, randomGood, problems };

  // ---- настройка общего интерфейса тренажёра (trainers/backprop/app.js) ----
  const UI = {
    ru: {
      wishesPh: 'Например: последовательность из четырёх шагов, состояние из двух чисел, ответ на каждом шаге, градиент затухает, softmax на три слова…',
      wishChips: ['градиент затухает', 'градиент взрывается, есть обрезка', 'ответ на каждом шаге', 'состояние из двух чисел', 'softmax: следующая буква', 'начальное состояние не ноль', 'LSTM: вентиль забывания хранит память', 'GRU: состояние копируется', 'LSTM: выход закрыт'],
      backupBad: 'Это не файл тренажёра рекуррентной сети.',
      pr: {
        docTitle: 'Тренажёр «Рекуррентная сеть»',
        memo: [
          'Ячейка на каждом шаге времени: $\\mathbf z_t = U\\mathbf x_t + W\\mathbf h_{t-1} + \\mathbf b$, $\\mathbf h_t = \\varphi(\\mathbf z_t)$; параметры $U$, $W$, $\\mathbf b$ одни на все шаги.',
          'Ответ $\\mathbf o_t = V\\mathbf h_t + \\mathbf c$ — после последнего шага или на каждом; потери шагов складываются. Для линейного выхода с $\\tfrac12(\\hat y - y)^2$, сигмоиды с BCE и softmax с CE $\\boldsymbol\\delta^{\\circ}_t = \\hat{\\mathbf y}_t - \\mathbf y_t$.',
          'Назад во времени: $\\partial L/\\partial\\mathbf h_t = V^{\\mathsf T}\\boldsymbol\\delta^{\\circ}_t + W^{\\mathsf T}\\boldsymbol\\delta_{t+1}$, $\\boldsymbol\\delta_t = \\partial L/\\partial\\mathbf h_t\\odot\\varphi\'(\\mathbf z_t)$.',
          'Градиенты общих весов — суммы по времени: $\\partial L/\\partial U = \\sum_t\\boldsymbol\\delta_t\\mathbf x_t^{\\mathsf T}$, $\\partial L/\\partial W = \\sum_t\\boldsymbol\\delta_t\\mathbf h_{t-1}^{\\mathsf T}$, $\\partial L/\\partial\\mathbf b = \\sum_t\\boldsymbol\\delta_t$. Обрезка: $\\kappa = \\min(1, \\tau/\\|\\nabla L\\|)$. Обновление: $\\theta + (-\\eta\\,\\kappa\\,\\partial L/\\partial\\theta)$.',
          'LSTM: каждый вентиль $\\mathbf g\\in\\{\\mathbf f, \\mathbf i, \\mathbf o\\}$ — это $\\sigma\\bigl(U^{g}\\mathbf x_t + W^{g}\\mathbf h_{t-1} + \\mathbf b^{g}\\bigr)$, кандидат $\\tilde{\\mathbf c}_t$ — такая же сумма через $\\tanh$; $\\mathbf c_t = \\mathbf f_t\\odot\\mathbf c_{t-1} + \\mathbf i_t\\odot\\tilde{\\mathbf c}_t$, $\\mathbf h_t = \\mathbf o_t\\odot\\tanh\\mathbf c_t$.',
          'GRU: вентили $\\mathbf z_t$ и $\\mathbf r_t$ считаются так же, $\\tilde{\\mathbf h}_t = \\tanh\\bigl(U^{h}\\mathbf x_t + W^{h}(\\mathbf r_t\\odot\\mathbf h_{t-1}) + \\mathbf b^{h}\\bigr)$, $\\mathbf h_t = (1 - \\mathbf z_t)\\odot\\mathbf h_{t-1} + \\mathbf z_t\\odot\\tilde{\\mathbf h}_t$; $\\mathbf z_t$ — доля нового.',
          'Назад в LSTM: $\\partial L/\\partial\\mathbf c_t = \\partial L/\\partial\\mathbf h_t\\odot\\mathbf o_t\\odot(1 - \\tanh^2\\mathbf c_t) + \\partial L/\\partial\\mathbf c_{t+1}\\odot\\mathbf f_{t+1}$, ошибка вентиля $\\boldsymbol\\delta^{g} = \\partial L/\\partial\\mathbf g\\odot\\mathbf g\\odot(1 - \\mathbf g)$. В GRU прямой путь к прошлому — множитель $1 - \\mathbf z_{t+1}$.'],
      },
    },
    en: {
      wishesPh: 'For example: a sequence of four steps, a state of two numbers, an answer at every step, a vanishing gradient, softmax over three words…',
      wishChips: ['a vanishing gradient', 'an exploding gradient with clipping', 'an answer at every step', 'a state of two numbers', 'softmax: the next letter', 'a non-zero initial state', 'LSTM: the forget gate keeps the memory', 'GRU: the state is copied', 'LSTM: the output is closed'],
      backupBad: 'This is not a recurrent network practice file.',
      pr: {
        docTitle: 'Practice “Recurrent network”',
        memo: [
          'The cell at every time step: $\\mathbf z_t = U\\mathbf x_t + W\\mathbf h_{t-1} + \\mathbf b$, $\\mathbf h_t = \\varphi(\\mathbf z_t)$; the parameters $U$, $W$, $\\mathbf b$ are the same for all steps.',
          'The answer $\\mathbf o_t = V\\mathbf h_t + \\mathbf c$ comes after the last step or at every step; the losses of the steps add up. For a linear output with $\\tfrac12(\\hat y - y)^2$, a sigmoid with BCE and softmax with CE $\\boldsymbol\\delta^{\\circ}_t = \\hat{\\mathbf y}_t - \\mathbf y_t$.',
          'Back in time: $\\partial L/\\partial\\mathbf h_t = V^{\\mathsf T}\\boldsymbol\\delta^{\\circ}_t + W^{\\mathsf T}\\boldsymbol\\delta_{t+1}$, $\\boldsymbol\\delta_t = \\partial L/\\partial\\mathbf h_t\\odot\\varphi\'(\\mathbf z_t)$.',
          'The gradients of the shared weights are sums over time: $\\partial L/\\partial U = \\sum_t\\boldsymbol\\delta_t\\mathbf x_t^{\\mathsf T}$, $\\partial L/\\partial W = \\sum_t\\boldsymbol\\delta_t\\mathbf h_{t-1}^{\\mathsf T}$, $\\partial L/\\partial\\mathbf b = \\sum_t\\boldsymbol\\delta_t$. Clipping: $\\kappa = \\min(1, \\tau/\\|\\nabla L\\|)$. Update: $\\theta + (-\\eta\\,\\kappa\\,\\partial L/\\partial\\theta)$.',
          'LSTM: every gate $\\mathbf g\\in\\{\\mathbf f, \\mathbf i, \\mathbf o\\}$ is $\\sigma\\bigl(U^{g}\\mathbf x_t + W^{g}\\mathbf h_{t-1} + \\mathbf b^{g}\\bigr)$, the candidate $\\tilde{\\mathbf c}_t$ is the same kind of sum through $\\tanh$; $\\mathbf c_t = \\mathbf f_t\\odot\\mathbf c_{t-1} + \\mathbf i_t\\odot\\tilde{\\mathbf c}_t$, $\\mathbf h_t = \\mathbf o_t\\odot\\tanh\\mathbf c_t$.',
          'GRU: the gates $\\mathbf z_t$ and $\\mathbf r_t$ are computed in the same way, $\\tilde{\\mathbf h}_t = \\tanh\\bigl(U^{h}\\mathbf x_t + W^{h}(\\mathbf r_t\\odot\\mathbf h_{t-1}) + \\mathbf b^{h}\\bigr)$, $\\mathbf h_t = (1 - \\mathbf z_t)\\odot\\mathbf h_{t-1} + \\mathbf z_t\\odot\\tilde{\\mathbf h}_t$; $\\mathbf z_t$ is the share of the new.',
          'Back in LSTM: $\\partial L/\\partial\\mathbf c_t = \\partial L/\\partial\\mathbf h_t\\odot\\mathbf o_t\\odot(1 - \\tanh^2\\mathbf c_t) + \\partial L/\\partial\\mathbf c_{t+1}\\odot\\mathbf f_{t+1}$, the error of a gate $\\boldsymbol\\delta^{g} = \\partial L/\\partial\\mathbf g\\odot\\mathbf g\\odot(1 - \\mathbf g)$. In GRU the direct path to the past is the factor $1 - \\mathbf z_{t+1}$.'],
      },
    },
    uz: {
      wishesPh: 'Masalan: to‘rt qadamli ketma-ketlik, ikki sonli holat, har qadamda javob, gradiyent so‘nadi, uch so‘zga softmax…',
      wishChips: ['gradiyent so‘nadi', 'gradiyent portlaydi, qirqish bor', 'har qadamda javob', 'ikki sonli holat', 'softmax: keyingi harf', 'boshlang‘ich holat nol emas', 'LSTM: unutish ventili xotirani saqlaydi', 'GRU: holat ko‘chiriladi', 'LSTM: chiqish yopiq'],
      backupBad: 'Bu rekurrent tarmoq mashqining fayli emas.',
      pr: {
        docTitle: '«Rekurrent tarmoq» mashqi',
        memo: [
          'Har bir vaqt qadamida yacheyka: $\\mathbf z_t = U\\mathbf x_t + W\\mathbf h_{t-1} + \\mathbf b$, $\\mathbf h_t = \\varphi(\\mathbf z_t)$; $U$, $W$, $\\mathbf b$ parametrlar barcha qadamlar uchun bitta.',
          'Javob $\\mathbf o_t = V\\mathbf h_t + \\mathbf c$ — oxirgi qadamdan keyin yoki har qadamda; qadamlar yo‘qotishlari qo‘shiladi. $\\tfrac12(\\hat y - y)^2$ bilan chiziqli chiqish, BCE bilan sigmoida va CE bilan softmax uchun $\\boldsymbol\\delta^{\\circ}_t = \\hat{\\mathbf y}_t - \\mathbf y_t$.',
          'Vaqt bo‘ylab orqaga: $\\partial L/\\partial\\mathbf h_t = V^{\\mathsf T}\\boldsymbol\\delta^{\\circ}_t + W^{\\mathsf T}\\boldsymbol\\delta_{t+1}$, $\\boldsymbol\\delta_t = \\partial L/\\partial\\mathbf h_t\\odot\\varphi\'(\\mathbf z_t)$.',
          'Umumiy vaznlar gradiyentlari — vaqt bo‘yicha yig‘indilar: $\\partial L/\\partial U = \\sum_t\\boldsymbol\\delta_t\\mathbf x_t^{\\mathsf T}$, $\\partial L/\\partial W = \\sum_t\\boldsymbol\\delta_t\\mathbf h_{t-1}^{\\mathsf T}$, $\\partial L/\\partial\\mathbf b = \\sum_t\\boldsymbol\\delta_t$. Qirqish: $\\kappa = \\min(1, \\tau/\\|\\nabla L\\|)$. Yangilash: $\\theta + (-\\eta\\,\\kappa\\,\\partial L/\\partial\\theta)$.',
          'LSTM: har bir $\\mathbf g\\in\\{\\mathbf f, \\mathbf i, \\mathbf o\\}$ ventil — $\\sigma\\bigl(U^{g}\\mathbf x_t + W^{g}\\mathbf h_{t-1} + \\mathbf b^{g}\\bigr)$, $\\tilde{\\mathbf c}_t$ nomzod — $\\tanh$ orqali o‘tgan shunday yig‘indi; $\\mathbf c_t = \\mathbf f_t\\odot\\mathbf c_{t-1} + \\mathbf i_t\\odot\\tilde{\\mathbf c}_t$, $\\mathbf h_t = \\mathbf o_t\\odot\\tanh\\mathbf c_t$.',
          'GRU: $\\mathbf z_t$ va $\\mathbf r_t$ ventillar shu tarzda hisoblanadi, $\\tilde{\\mathbf h}_t = \\tanh\\bigl(U^{h}\\mathbf x_t + W^{h}(\\mathbf r_t\\odot\\mathbf h_{t-1}) + \\mathbf b^{h}\\bigr)$, $\\mathbf h_t = (1 - \\mathbf z_t)\\odot\\mathbf h_{t-1} + \\mathbf z_t\\odot\\tilde{\\mathbf h}_t$; $\\mathbf z_t$ — yangining ulushi.',
          'LSTM da orqaga: $\\partial L/\\partial\\mathbf c_t = \\partial L/\\partial\\mathbf h_t\\odot\\mathbf o_t\\odot(1 - \\tanh^2\\mathbf c_t) + \\partial L/\\partial\\mathbf c_{t+1}\\odot\\mathbf f_{t+1}$, ventil xatosi $\\boldsymbol\\delta^{g} = \\partial L/\\partial\\mathbf g\\odot\\mathbf g\\odot(1 - \\mathbf g)$. GRU da o‘tmishga to‘g‘ri yo‘l — $1 - \\mathbf z_{t+1}$ ko‘paytuvchi.'],
      },
    },
  };
  MC.trainerConf = {
    core: MC.rnnTrainer._pure,
    views: MC.rnnViews,
    store: 'rnn-trainer',
    host: 'rn',
    lessons: ['8.1', '8.3'],
    file: 'rnn-',
    ui: UI,
    // под шагами: 3D-модель, ссылка на лабораторию, разбор по шагам, полная расшифровка, «Что по чему»
    cardExtra: (p, ctx) => {
      const parts = [
        MC.rnn3D && MC.rnn3D.mount(p, ctx),
        MC.rnnLab && MC.rnnLab.cardLink(p, ctx),
        MC.nnWalkP && MC.nnWalkP.mount(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.rnnViews })),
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
