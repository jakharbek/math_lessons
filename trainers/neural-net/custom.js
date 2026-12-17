/* =====================================================================================
 * Тренажёр «Нейронная сеть» — «Своя сеть» (конструктор задачи) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js: тот же заказ, лента задач, шаги с полями, значки поля, контрольная,
 * печать, резервная копия. Отличия задаются здесь: ядро MC.nnTrainer._pure, рисунок MC.nnViews, ключ хранения
 * mc:nn-trainer[:язык], разделы #nn-order и #nn-solve, «Полная расшифровка» (MC.nnSheet) под шагами задачи
 * и «Своя сеть» под заказом.
 *
 * «Своя сеть»: число входов, слои (нейронов 1–4, активация), потери, η, шагов обучения, числа x, y, W, b —
 * вручную или «Случайные числа». «Добавить задачу» проверяет сеть так же, как задачу от ИИ (validate):
 * размеры, совместимость выхода и потерь, излом ReLU, переполнение.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const A = MC.nnArch.dense;
  const STR = {
    ru: {
      title: 'Своя сеть', sub: 'Соберите архитектуру и числа сами — тренажёр сделает из них задачу со всеми шагами и полной расшифровкой.',
      inputs: 'Входов', layer: (l, last) => (last ? 'Выходной слой ' : 'Слой ') + l, neurons: 'нейронов', act: 'активация',
      addLayer: 'Добавить слой', rmLayer: 'Убрать слой', loss: 'Потери', eta: 'Темп обучения η', steps: 'Шагов обучения',
      losses: { mse: 'квадратичные ½Σ(ŷ − y)²', bce: 'перекрёстная энтропия (сигмоида)', ce: 'перекрёстная энтропия (softmax)' },
      nums: 'Числа задачи', x: 'Вход x', y: 'Ответ y', W: (l) => 'Веса W^[' + l + ']', b: (l) => 'Сдвиги b^[' + l + ']',
      random: 'Случайные числа', add: 'Добавить задачу', added: 'Задача добавлена в список.', weights: (n, m) => 'весов: ' + n + ' из ' + m,
      bad: 'Сеть не подходит:', badNum: (s) => 'не число: «' + s + '»', tooMany: (m) => 'весов больше ' + m + ' — уменьшите слои',
      needSoft: 'softmax на выходе — только с перекрёстной энтропией (softmax) и хотя бы двумя выходами',
      needCe: 'перекрёстной энтропии (softmax) нужен выход softmax, а ответ y — один 1, остальные 0',
      needBce: 'перекрёстной энтропии (сигмоида) нужен выход «сигмоида», а y — от 0 до 1',
      name: (s) => 'Своя сеть ' + s, story: (s) => 'Сеть ' + s + '. Числа задали вы.',
      idea: 'Своя сеть: те же шаги — прямой проход, ошибка, обратный проход, обновление и проверка.',
    },
    en: {
      title: 'Your own network', sub: 'Build the architecture and the numbers yourself — the trainer turns them into a problem with all the steps and the full decoding.',
      inputs: 'Inputs', layer: (l, last) => (last ? 'Output layer ' : 'Layer ') + l, neurons: 'neurons', act: 'activation',
      addLayer: 'Add a layer', rmLayer: 'Remove a layer', loss: 'Loss', eta: 'Learning rate η', steps: 'Training steps',
      losses: { mse: 'squared ½Σ(ŷ − y)²', bce: 'cross-entropy (sigmoid)', ce: 'cross-entropy (softmax)' },
      nums: 'The numbers', x: 'Input x', y: 'Answer y', W: (l) => 'Weights W^[' + l + ']', b: (l) => 'Biases b^[' + l + ']',
      random: 'Random numbers', add: 'Add the problem', added: 'The problem is added to the list.', weights: (n, m) => 'weights: ' + n + ' of ' + m,
      bad: 'The network does not fit:', badNum: (s) => 'not a number: “' + s + '”', tooMany: (m) => 'more than ' + m + ' weights — make the layers smaller',
      needSoft: 'a softmax output goes only with cross-entropy (softmax) and at least two outputs',
      needCe: 'cross-entropy (softmax) needs a softmax output and y with one 1 and the rest 0',
      needBce: 'cross-entropy (sigmoid) needs a sigmoid output and y from 0 to 1',
      name: (s) => 'Your network ' + s, story: (s) => 'A network ' + s + '. You chose the numbers.',
      idea: 'Your own network: the same steps — forward pass, error, backward pass, update and check.',
    },
    uz: {
      title: 'O‘z tarmog‘ingiz', sub: 'Arxitektura va sonlarni o‘zingiz tuzing — trenajyor ulardan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.',
      inputs: 'Kirishlar', layer: (l, last) => (last ? 'Chiqish qatlami ' : 'Qatlam ') + l, neurons: 'neyron', act: 'aktivatsiya',
      addLayer: 'Qatlam qo‘shish', rmLayer: 'Qatlamni olib tashlash', loss: 'Yo‘qotish', eta: 'O‘rganish tezligi η', steps: 'O‘qitish qadamlari',
      losses: { mse: 'kvadratik ½Σ(ŷ − y)²', bce: 'kross-entropiya (sigmoida)', ce: 'kross-entropiya (softmax)' },
      nums: 'Masala sonlari', x: 'Kirish x', y: 'Javob y', W: (l) => 'Vaznlar W^[' + l + ']', b: (l) => 'Siljishlar b^[' + l + ']',
      random: 'Tasodifiy sonlar', add: 'Masalani qo‘shish', added: 'Masala ro‘yxatga qo‘shildi.', weights: (n, m) => 'vaznlar: ' + m + ' tadan ' + n,
      bad: 'Tarmoq mos emas:', badNum: (s) => 'son emas: «' + s + '»', tooMany: (m) => 'vaznlar ' + m + ' tadan ko‘p — qatlamlarni kichraytiring',
      needSoft: 'chiqishdagi softmax faqat kross-entropiya (softmax) bilan va kamida ikki chiqish bilan',
      needCe: 'kross-entropiyaga (softmax) softmax chiqish kerak, y esa — bitta 1, qolganlari 0',
      needBce: 'kross-entropiyaga (sigmoida) sigmoida chiqish kerak, y — 0 dan 1 gacha',
      name: (s) => 'O‘z tarmog‘ingiz ' + s, story: (s) => 'Tarmoq ' + s + '. Sonlarni siz tanladingiz.',
      idea: 'O‘z tarmog‘ingiz: o‘sha qadamlar — to‘g‘ri o‘tish, xatolik, teskari o‘tish, yangilash va tekshiruv.',
    },
  };

  const r2 = (v) => Math.round(v * 10) / 10;
  const rnd = (lo, hi) => r2(lo + Math.random() * (hi - lo));
  /** Пустые места под числа по размерам сети, прежние числа сохраняются. */
  function shape(s) {
    const L = s.sizes.length - 1;
    const keep = (a, n, f) => Array.from({ length: n }, (_, i) => (a && a[i] != null ? a[i] : f(i)));
    s.x = keep(s.x, s.sizes[0], () => 1);
    s.y = keep(s.y, s.sizes[L], (i) => (i === 0 ? 1 : 0));
    s.W = Array.from({ length: L }, (_, l) => keep(s.W && s.W[l], s.sizes[l + 1], (i) => keep(s.W && s.W[l] && s.W[l][i], s.sizes[l], (j) => r2(((i + j) % 2 ? -0.3 : 0.5)))));
    s.b = Array.from({ length: L }, (_, l) => keep(s.b && s.b[l], s.sizes[l + 1], () => 0.1));
    while (s.acts.length < L) s.acts.splice(s.acts.length - 1, 0, 'relu');
    s.acts.length = L;
  }
  function randomize(s) {
    const L = s.sizes.length - 1;
    s.x = s.sizes[0] ? Array.from({ length: s.sizes[0] }, () => rnd(-2, 2) || 1) : [];
    s.W = Array.from({ length: L }, (_, l) => Array.from({ length: s.sizes[l + 1] }, () => Array.from({ length: s.sizes[l] }, () => rnd(-1, 1) || 0.5)));
    s.b = Array.from({ length: L }, (_, l) => Array.from({ length: s.sizes[l + 1] }, () => rnd(-0.5, 0.5)));
    const n = s.sizes[L];
    if (s.loss === 'ce') {
      const k = Math.floor(Math.random() * n);
      s.y = Array.from({ length: n }, (_, i) => (i === k ? 1 : 0));
    } else if (s.loss === 'bce') s.y = Array.from({ length: n }, () => (Math.random() < 0.5 ? 0 : 1));
    else s.y = Array.from({ length: n }, () => rnd(-1, 2));
  }
  const parseNum = (t) => {
    const v = Number(String(t).trim().replace(/\s+/g, '').replace(',', '.').replace('−', '-'));
    return Number.isFinite(v) ? v : NaN;
  };
  const showNum = (v, lang) => (lang === 'en' ? String(v) : String(v).replace('.', ','));

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const S = STR[lang] || STR.ru;
    const AN = A.ACT_NAME[lang] || A.ACT_NAME.ru;
    const G = ctx.G;
    const s = MC.storage.get('nn-custom', null) || { sizes: [2, 2, 1], acts: ['relu', 'id'], loss: 'mse', eta: 0.1, steps: 1 };
    if (!Array.isArray(s.sizes) || s.sizes.length < 2 || s.sizes.length > A.MAX_LAYERS + 1) Object.assign(s, { sizes: [2, 2, 1], acts: ['relu', 'id'] });
    shape(s);
    const el = H('details', { class: 'nn-custom tr-card' });
    const body = H('div', { class: 'nn-custom-in' });
    el.append(H('summary', { class: 'nn-custom-sum' }, H('b', null, S.title), H('span', { class: 'tr-note-small' }, ' — ' + S.sub)), body);
    const msg = H('div', { class: 'nn-custom-msg', 'aria-live': 'polite' });
    const keep = () => MC.storage.set('nn-custom', s);
    const sel = (opts, cur, on, label) => {
      const e = H('select', { class: 'nn-select', 'aria-label': label }, opts.map(([v, t]) => H('option', { value: String(v), selected: String(v) === String(cur) ? '' : null }, t)));
      e.addEventListener('change', () => on(e.value));
      return e;
    };
    const cell = (get, set, label) => {
      const i = H('input', { class: 'nn-num', inputmode: 'decimal', value: showNum(get(), lang), 'aria-label': label, size: '6' });
      i.addEventListener('input', () => {
        const v = parseNum(i.value);
        i.classList.toggle('bad', !Number.isFinite(v));
        if (Number.isFinite(v)) { set(v); keep(); }
      });
      return i;
    };
    const wCount = () => s.sizes.slice(1).reduce((a, n, k) => a + n * s.sizes[k], 0);
    function render() {
      const L = s.sizes.length - 1;
      const N = Array.from({ length: A.MAX_N }, (_, k) => [k + 1, String(k + 1)]);
      const arch = H('div', { class: 'nn-arch' },
        H('div', { class: 'nn-layer' }, H('span', { class: 'tr-label' }, S.inputs), sel(N, s.sizes[0], (v) => { s.sizes[0] = +v; shape(s); keep(); render(); }, S.inputs)));
      for (let l = 1; l <= L; l++) {
        const last = l === L;
        const acts = (last ? A.OUT_ACTS : A.ACTS).map((a) => [a, AN[a]]);
        arch.append(H('div', { class: 'nn-layer' }, H('span', { class: 'tr-label' }, S.layer(l, last)),
          sel(N, s.sizes[l], (v) => { s.sizes[l] = +v; shape(s); keep(); render(); }, S.layer(l, last) + ': ' + S.neurons), H('span', { class: 'tr-note-small' }, S.neurons),
          sel(acts, s.acts[l - 1], (v) => { s.acts[l - 1] = v; if (last && v === 'softmax') s.loss = 'ce'; keep(); render(); }, S.layer(l, last) + ': ' + S.act)));
      }
      const addL = MC.ui.button(S.addLayer, { small: true, icon: 'plus' });
      addL.disabled = L >= A.MAX_LAYERS;
      addL.addEventListener('click', () => { s.sizes.splice(L, 0, 2); s.acts.splice(L - 1, 0, 'relu'); shape(s); keep(); render(); });
      const rmL = MC.ui.button(S.rmLayer, { small: true, icon: 'close' });
      rmL.disabled = L <= 1;
      rmL.addEventListener('click', () => { s.sizes.splice(L - 1, 1); s.acts.splice(L - 2, 1); shape(s); keep(); render(); });
      arch.append(H('div', { class: 'nn-layer btns' }, addL, rmL, H('span', { class: 'tr-note-small' + (wCount() > A.MAX_W ? ' bad' : '') }, S.weights(wCount(), A.MAX_W))));
      const opts = H('div', { class: 'nn-opts' },
        H('label', null, H('span', { class: 'tr-label' }, S.loss), sel(A.LOSSES.map((k) => [k, S.losses[k]]), s.loss, (v) => { s.loss = v; keep(); }, S.loss)),
        H('label', null, H('span', { class: 'tr-label' }, S.eta), cell(() => s.eta, (v) => { s.eta = v; }, S.eta)),
        H('label', null, H('span', { class: 'tr-label' }, S.steps), sel([[0, '0'], [1, '1'], [2, '2']], s.steps, (v) => { s.steps = +v; keep(); }, S.steps)));
      const grid = (M, label, rowsLabel) => H('div', { class: 'nn-grid', role: 'group', 'aria-label': label },
        H('span', { class: 'tr-label' }, label),
        H('div', { class: 'nn-mat', style: 'grid-template-columns: repeat(' + M[0].length + ', auto)' }, M.flatMap((row, i) => row.map((_, j) => cell(() => M[i][j], (v) => { M[i][j] = v; }, rowsLabel + ' ' + (i + 1) + ',' + (j + 1))))));
      const col = (v, label) => grid(v.map((a) => [a]).map((r, i) => r.map(() => v[i])), label, label);
      const vec = (v, label) => H('div', { class: 'nn-grid', role: 'group', 'aria-label': label }, H('span', { class: 'tr-label' }, label),
        H('div', { class: 'nn-mat', style: 'grid-template-columns: auto' }, v.map((_, i) => cell(() => v[i], (x) => { v[i] = x; }, label + ' ' + (i + 1)))));
      void col;
      const numsBox = H('div', { class: 'nn-nums' }, vec(s.x, S.x));
      for (let l = 1; l <= L; l++) numsBox.append(grid(s.W[l - 1], S.W(l), S.W(l)), vec(s.b[l - 1], S.b(l)));
      numsBox.append(vec(s.y, S.y));
      const rand = MC.ui.button(S.random, { small: true, icon: 'reset' });
      rand.addEventListener('click', () => { randomize(s); keep(); render(); });
      const add = MC.ui.button(S.add, { primary: true, icon: 'plus' });
      add.addEventListener('click', submit);
      body.replaceChildren(H('div', { class: 'nn-custom-row' }, arch, opts), H('h4', { class: 'nn-custom-h' }, S.nums), numsBox, H('div', { class: 'nn-custom-btns' }, rand, add), msg);
    }
    function problems() {
      const errs = [];
      const L = s.sizes.length - 1;
      const out = s.acts[L - 1];
      if (wCount() > A.MAX_W) errs.push(S.tooMany(A.MAX_W));
      if (out === 'softmax' && (s.loss !== 'ce' || s.sizes[L] < 2)) errs.push(S.needSoft);
      if (s.loss === 'ce' && (out !== 'softmax' || !s.y.every((v) => v === 0 || v === 1) || s.y.reduce((a, v) => a + v, 0) !== 1)) errs.push(S.needCe);
      if (s.loss === 'bce' && (out !== 'sig' || !s.y.every((v) => v >= 0 && v <= 1))) errs.push(S.needBce);
      body.querySelectorAll('input.nn-num.bad').forEach((i) => errs.push(S.badNum(i.value)));
      return errs;
    }
    function submit() {
      const errs = problems();
      let r = null;
      if (!errs.length) {
        const arch = A.archText(s, lang);
        r = G.validate({ kind: 'dense', level: 2, title: S.name(A.archShort(s)), story: S.story(arch), idea: S.idea, dense: JSON.parse(JSON.stringify(s)) }, lang, { source: 'custom' });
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

  MC.nnCustom = { panel, STR, shape, randomize };

  // ---- настройка общего интерфейса тренажёра (trainers/backprop/app.js) ----
  const UI = {
    ru: {
      wishesPh: 'Например: сеть 2–3–1 с ReLU, ReLU, который гасит нейрон, softmax на три класса, два шага обучения…',
      wishChips: ['ReLU, который гасит нейрон', 'сигмоида и перекрёстная энтропия', 'softmax на три класса', 'три слоя и tanh', 'слишком большой шаг η'],
      backupBad: 'Это не файл тренажёра нейронной сети.',
      pr: {
        docTitle: 'Тренажёр «Нейронная сеть»',
        memo: [
          'Прямой проход слоя: $\\mathbf z^{[l]} = W^{[l]}\\mathbf a^{[l-1]} + \\mathbf b^{[l]}$, $\\mathbf a^{[l]} = \\varphi(\\mathbf z^{[l]})$; $\\mathbf a^{[0]} = \\mathbf x$, выход $\\hat{\\mathbf y} = \\mathbf a^{[L]}$.',
          'Ошибка выхода: $\\boldsymbol\\delta^{[L]} = \\partial L/\\partial \\mathbf z^{[L]}$; для линейного выхода с $\\tfrac12(\\hat y - y)^2$, сигмоиды с перекрёстной энтропией и softmax с перекрёстной энтропией это $\\hat{\\mathbf y} - \\mathbf y$.',
          'Назад: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$ — со старыми весами; градиенты: $\\partial L/\\partial W^{[l]} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}$, $\\partial L/\\partial \\mathbf b^{[l]} = \\boldsymbol\\delta^{[l]}$.',
          'Обновление — все параметры сразу: $\\theta_1 = \\theta_0 + (-\\eta\\,\\partial L/\\partial \\theta)$; проверка — прямой проход с новыми весами.'],
      },
    },
    en: {
      wishesPh: 'For example: a 2–3–1 network with ReLU, a ReLU that switches a neuron off, softmax over three classes, two training steps…',
      wishChips: ['a ReLU that switches a neuron off', 'sigmoid and cross-entropy', 'softmax over three classes', 'three layers and tanh', 'a step η that is too big'],
      backupBad: 'This is not a neural network practice file.',
      pr: {
        docTitle: 'Practice “Neural network”',
        memo: [
          'Forward pass of a layer: $\\mathbf z^{[l]} = W^{[l]}\\mathbf a^{[l-1]} + \\mathbf b^{[l]}$, $\\mathbf a^{[l]} = \\varphi(\\mathbf z^{[l]})$; $\\mathbf a^{[0]} = \\mathbf x$, the output is $\\hat{\\mathbf y} = \\mathbf a^{[L]}$.',
          'Output error: $\\boldsymbol\\delta^{[L]} = \\partial L/\\partial \\mathbf z^{[L]}$; for a linear output with $\\tfrac12(\\hat y - y)^2$, a sigmoid with cross-entropy and softmax with cross-entropy it is $\\hat{\\mathbf y} - \\mathbf y$.',
          'Backwards: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$ — with the old weights; gradients: $\\partial L/\\partial W^{[l]} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}$, $\\partial L/\\partial \\mathbf b^{[l]} = \\boldsymbol\\delta^{[l]}$.',
          'The update — all parameters at once: $\\theta_1 = \\theta_0 + (-\\eta\\,\\partial L/\\partial \\theta)$; the check is a forward pass with the new weights.'],
      },
    },
    uz: {
      wishesPh: 'Masalan: ReLU bilan 2–3–1 tarmoq, neyronni o‘chiradigan ReLU, uch sinfga softmax, ikki o‘qitish qadami…',
      wishChips: ['neyronni o‘chiradigan ReLU', 'sigmoida va kross-entropiya', 'uch sinfga softmax', 'uch qatlam va tanh', 'juda katta η qadam'],
      backupBad: 'Bu neyron tarmoq mashqining fayli emas.',
      pr: {
        docTitle: '«Neyron tarmoq» mashqi',
        memo: [
          'Qatlamning to‘g‘ri o‘tishi: $\\mathbf z^{[l]} = W^{[l]}\\mathbf a^{[l-1]} + \\mathbf b^{[l]}$, $\\mathbf a^{[l]} = \\varphi(\\mathbf z^{[l]})$; $\\mathbf a^{[0]} = \\mathbf x$, chiqish $\\hat{\\mathbf y} = \\mathbf a^{[L]}$.',
          'Chiqish xatosi: $\\boldsymbol\\delta^{[L]} = \\partial L/\\partial \\mathbf z^{[L]}$; $\\tfrac12(\\hat y - y)^2$ bilan chiziqli chiqish, kross-entropiya bilan sigmoida va kross-entropiya bilan softmax uchun bu $\\hat{\\mathbf y} - \\mathbf y$.',
          'Orqaga: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$ — eski vaznlar bilan; gradiyentlar: $\\partial L/\\partial W^{[l]} = \\boldsymbol\\delta^{[l]}(\\mathbf a^{[l-1]})^{\\mathsf T}$, $\\partial L/\\partial \\mathbf b^{[l]} = \\boldsymbol\\delta^{[l]}$.',
          'Yangilash — barcha parametrlar birdaniga: $\\theta_1 = \\theta_0 + (-\\eta\\,\\partial L/\\partial \\theta)$; tekshiruv — yangi vaznlar bilan to‘g‘ri o‘tish.'],
      },
    },
  };
  MC.trainerConf = {
    core: MC.nnTrainer._pure,
    views: MC.nnViews,
    store: 'nn-trainer',
    host: 'nn',
    lessons: ['8.1', '8.2', '8.3'],
    file: 'neural-net-',
    ui: UI,
    // под шагами: «Разбор по шагам» этой задачи (MC.nnWalkP), лист «Полная расшифровка» (MC.nnSheet) и «Что по чему» (MC.nnWbw)
    cardExtra: (p, ctx) => {
      const parts = [MC.nnWalkP && MC.nnWalkP.mount(p, ctx), MC.nnSheet && MC.nnSheet.mount(p, ctx), MC.nnWbw && MC.nnWbw.mount(p, ctx)].filter(Boolean);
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
