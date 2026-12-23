/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» — 3D-модель развёрнутой сети (MC.rnn3D).
 *
 * Сцена SVG с перспективой (камера — MC.cam3d): время идёт вправо, слои — вверх (вход, сумма z, состояние h, ответ, потери),
 * нейроны одного слоя уходят в глубину; общие параметры U, W, b, V, c — отдельным щитом слева. Уже 560 px время идёт вниз.
 * Уровни: вся сеть → шаг времени → величина (её путь из прошлого и в будущее) → слагаемые. Числа — модель величин MC.rnnQ,
 * нерешённое — «?» (как на рисунке views.js); разбор величины — MC.rnnViews.inspector.
 *
 * Чистая часть (работает в Node, tests/js/rnntrainer.test.js):
 *   scene(p, n, vert) → {cells: [{id, t, pos, w, h}], edges: [{a, b, w}], frames: [{t, …}], titles};
 *   path(M, id) → {back, fwd} — все величины, от которых зависит id и на которые она влияет;
 *   terms(M, id, grad) → слагаемые значения (вес · вход, сдвиг) или производной (по каждому пути — накопленная · локальная);
 *   passStages(p, n, phase, lang) → шаги «Прохода по времени».
 * Ячейки LSTM и GRU дают свои scene, terms, passStages и тексты через ADAPT.<kind> (gnet3d.js); окно, камера и панель — общие.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const C3 = MC.cam3d;
  const H = (...a) => MC.h(...a);
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const CW = 2.1;
  const CH = 1.2;
  const TH = 0.35;
  const FOV = 0.34; // слабая перспектива: столбцы нейронов не закрывают друг друга
  const DX = 7.4;
  const DZ = 3.4;
  const VR = 1.95; // между нейронами, когда время идёт вниз: они стоят столбиком
  const GAP = 0.75; // между строками щита параметров — место под имя
  const LV = { x: 0, z: 3.2, h: 6, o: 9, yh: 11.4, y: 11.4, Lt: 14, L: 16.4 };
  const TXT = {
    ru: {
      title: '3D-модель сети', sub: 'развёрнутая сеть в объёме: время, память, пути градиента', phase: { fw: 'Прямой проход', bw: 'Обратный проход', re: 'После обновления' }, iterN: (n) => 'n = ' + n, iter: 'Шаг обучения',
      root: 'Вся сеть', step: (t) => (t ? 'Шаг времени ' + t : 'Начало'), steps: 'Шаги времени', level: 'Уровень', levels: ['вся сеть', 'шаг времени', 'величина и её путь'],
      pass: 'Проход по времени', path: 'Весь путь', near: 'Крупнее', views: { d3: '3D', front: 'Спереди' }, plus: 'Приблизить', minus: 'Отдалить', home: 'Вписать всю сеть', shared: 'общие параметры', cell: 'ячейка',
      lv: { x: 'вход x', z: 'сумма z', h: 'состояние h', o: 'до активации o', yh: 'ответ ŷ', L: 'потери L' },
      keys: 'Тянуть — вращать, Shift + тянуть — сдвигать, Ctrl + колесо или щипок — приближать; ← → ↑ ↓ — поворот, + − — масштаб, 0 — вся сеть, Esc — на уровень выше.',
      about: (T, n, m) => 'Одна и та же ячейка нарисована ' + T + ' раза: это её копии во времени. Параметров всего ' + n + '; если бы у каждого шага были свои, понадобилось бы ' + m + '.',
      how: 'Щёлкните величину: загорится её путь — всё, от чего она зависит в прошлом, и всё, на что влияет дальше. Щёлкните параметр — от него пойдут линии ко всем шагам времени.',
      stepP: { fw: 'Ячейка берёт вход этого шага и состояние предыдущего, складывает с весами и пропускает через активацию. Новое состояние уходит вправо.', bw: 'Ошибка приходит справа, из следующего состояния, и сверху, из ответа, если он есть на этом шаге. Умноженная на производную активации, она уходит дальше в прошлое.' },
      dep: (n) => 'Зависит от величин: ' + n, inf: (n) => 'Влияет на величин: ' + n, sum: 'Слагаемые', sumHint: 'Нажмите слагаемое — на модели загорятся его множители. «Сложить по одному» покажет, как набирается число.', add: 'Сложить по одному', run: (k, n, v) => 'Сумма первых ' + k + ' из ' + n + ': ' + v,
      th: ['Слагаемое', 'Числа', 'Вклад'], less: 'меньше', more: 'больше', unk: 'не решено', show: 'Показать числа шага', warn: 'Шаг станет подсмотренным (минус звезда)', drag: 'Щёлкните модель, чтобы приближать колесом',
      st: { x: (t) => ['Вход шага ' + t, 'На шаге ' + t + ' приходит новый вход.'], z: (t) => ['Сумма z' + t, 'Вход умножается на $U$, прошлое состояние — на $W$; складываем и прибавляем сдвиг.'], h: (t) => ['Состояние h' + t, 'Активация сжимает сумму: это новая память сети.'], o: (t) => ['Ответ', 'Ответ читается из состояния шага ' + t + ' через $V$ и $c$.'], L: () => ['Потери', 'Ответы сравниваются с верными.'], bo: (t) => ['Ошибка выхода', 'Обратный путь начинается с $\\delta^{\\circ}$ на шаге ' + t + '.'], bh: (t) => ['∂L/∂h' + t, 'К состоянию приходят вклады: через ответ этого шага и через следующее состояние.'], bz: (t) => ['Ошибка δ' + t, 'Умножаем на $\\varphi\'(z)$: ошибка шага ' + t + '.'], g: () => ['Градиенты', 'Вклады всех шагов времени складываются в градиент общих параметров.'] },
    },
    en: {
      title: '3D model of the network', sub: 'the unrolled network in space: time, memory, gradient paths', phase: { fw: 'Forward pass', bw: 'Backward pass', re: 'After the update' }, iterN: (n) => 'n = ' + n, iter: 'Training step',
      root: 'The whole network', step: (t) => (t ? 'Time step ' + t : 'Start'), steps: 'Time steps', level: 'Level', levels: ['the whole network', 'a time step', 'a quantity and its path'],
      pass: 'Walk through time', path: 'The whole path', near: 'Closer', views: { d3: '3D', front: 'Front' }, plus: 'Zoom in', minus: 'Zoom out', home: 'Fit the whole network', shared: 'shared parameters', cell: 'the cell',
      lv: { x: 'input x', z: 'sum z', h: 'state h', o: 'before activation o', yh: 'answer ŷ', L: 'loss L' },
      keys: 'Drag to rotate, Shift + drag to move, Ctrl + wheel or pinch to zoom; ← → ↑ ↓ rotate, + − zoom, 0 — the whole network, Esc — one level up.',
      about: (T, n, m) => 'The same cell is drawn ' + T + ' times: these are its copies in time. There are only ' + n + ' parameters; if every step had its own, ' + m + ' would be needed.',
      how: 'Click a quantity: its path lights up — everything it depends on in the past and everything it affects later. Click a parameter and lines go from it to all time steps.',
      stepP: { fw: 'The cell takes the input of this step and the previous state, adds them with weights and passes the sum through the activation. The new state goes right.', bw: 'The error comes from the right, from the next state, and from above, from the answer, if this step has one. Multiplied by the derivative of the activation, it goes further into the past.' },
      dep: (n) => 'Depends on quantities: ' + n, inf: (n) => 'Affects quantities: ' + n, sum: 'The terms', sumHint: 'Press a term — its factors light up on the model. “Add one by one” shows how the number builds up.', add: 'Add one by one', run: (k, n, v) => 'The sum of the first ' + k + ' of ' + n + ': ' + v,
      th: ['Term', 'Numbers', 'Contribution'], less: 'less', more: 'more', unk: 'not solved', show: 'Show the numbers of the step', warn: 'The step will be marked as peeked (one star less)', drag: 'Click the model to zoom with the wheel',
      st: { x: (t) => ['The input of step ' + t, 'At step ' + t + ' a new input arrives.'], z: (t) => ['The sum z' + t, 'The input is multiplied by $U$, the previous state by $W$; add them up with the bias.'], h: (t) => ['The state h' + t, 'The activation squeezes the sum: this is the new memory.'], o: (t) => ['The answer', 'The answer is read from the state of step ' + t + ' through $V$ and $c$.'], L: () => ['The loss', 'The answers are compared with the correct ones.'], bo: (t) => ['The output error', 'The way back starts with $\\delta^{\\circ}$ at step ' + t + '.'], bh: (t) => ['∂L/∂h' + t, 'Contributions reach the state through the answer of this step and through the next state.'], bz: (t) => ['The error δ' + t, 'Multiply by $\\varphi\'(z)$: the error of step ' + t + '.'], g: () => ['The gradients', 'The contributions of all time steps add up to the gradient of the shared parameters.'] },
    },
    uz: {
      title: 'Tarmoqning 3D modeli', sub: 'yoyilgan tarmoq fazoda: vaqt, xotira, gradiyent yo‘llari', phase: { fw: 'To‘g‘ri o‘tish', bw: 'Teskari o‘tish', re: 'Yangilashdan keyin' }, iterN: (n) => 'n = ' + n, iter: 'O‘qitish qadami',
      root: 'Butun tarmoq', step: (t) => (t ? t + '-vaqt qadami' : 'Boshi'), steps: 'Vaqt qadamlari', level: 'Daraja', levels: ['butun tarmoq', 'vaqt qadami', 'kattalik va uning yo‘li'],
      pass: 'Vaqt bo‘ylab yurish', path: 'Butun yo‘l', near: 'Yaqinroq', views: { d3: '3D', front: 'Old tomondan' }, plus: 'Yaqinlashtirish', minus: 'Uzoqlashtirish', home: 'Butun tarmoqni sig‘dirish', shared: 'umumiy parametrlar', cell: 'yacheyka',
      lv: { x: 'kirish x', z: 'yig‘indi z', h: 'holat h', o: 'aktivatsiyagacha o', yh: 'javob ŷ', L: 'yo‘qotish L' },
      keys: 'Torting — aylanadi, Shift + torting — siljiydi, Ctrl + g‘ildirak yoki ikki barmoq — yaqinlashadi; ← → ↑ ↓ — burish, + − — masshtab, 0 — butun tarmoq, Esc — bir daraja yuqoriga.',
      about: (T, n, m) => 'Bitta yacheyka ' + T + ' marta chizilgan: bular uning vaqtdagi nusxalari. Parametrlar hammasi bo‘lib ' + n + ' ta; har qadamning o‘ziniki bo‘lganda ' + m + ' ta kerak bo‘lardi.',
      how: 'Kattalikni bosing: uning yo‘li yonadi — o‘tmishda nimalarga bog‘liqligi va keyin nimalarga ta’sir qilishi. Parametrni bossangiz, undan barcha vaqt qadamlariga chiziqlar boradi.',
      stepP: { fw: 'Yacheyka shu qadam kirishini va oldingi holatni oladi, vaznlar bilan qo‘shadi va aktivatsiyadan o‘tkazadi. Yangi holat o‘ngga ketadi.', bw: 'Xato o‘ngdan, keyingi holatdan, va bu qadamda javob bo‘lsa — yuqoridan, javobdan keladi. Aktivatsiya hosilasiga ko‘paytirilib, o‘tmishga yana davom etadi.' },
      dep: (n) => 'Bog‘liq bo‘lgan kattaliklar: ' + n, inf: (n) => 'Ta’sir qiladigan kattaliklar: ' + n, sum: 'Qo‘shiluvchilar', sumHint: 'Qo‘shiluvchini bosing — modelda uning ko‘paytuvchilari yonadi. «Bittalab qo‘shish» son qanday yig‘ilishini ko‘rsatadi.', add: 'Bittalab qo‘shish', run: (k, n, v) => n + ' tadan dastlabki ' + k + ' tasining yig‘indisi: ' + v,
      th: ['Qo‘shiluvchi', 'Sonlar', 'Hissa'], less: 'kam', more: 'ko‘p', unk: 'yechilmagan', show: 'Qadam sonlarini ko‘rsatish', warn: 'Qadam ko‘rib olingan deb belgilanadi (bitta yulduz kam)', drag: 'G‘ildirak bilan yaqinlashtirish uchun modelni bosing',
      st: { x: (t) => [t + '-qadam kirishi', t + '-qadamda yangi kirish keladi.'], z: (t) => ['z' + t + ' yig‘indi', 'Kirish $U$ ga, oldingi holat $W$ ga ko‘paytiriladi; siljish bilan qo‘shamiz.'], h: (t) => ['h' + t + ' holat', 'Aktivatsiya yig‘indini siqadi: bu tarmoqning yangi xotirasi.'], o: (t) => ['Javob', 'Javob ' + t + '-qadam holatidan $V$ va $c$ orqali o‘qiladi.'], L: () => ['Yo‘qotish', 'Javoblar to‘g‘rilari bilan solishtiriladi.'], bo: (t) => ['Chiqish xatosi', 'Orqaga yo‘l ' + t + '-qadamdagi $\\delta^{\\circ}$ dan boshlanadi.'], bh: (t) => ['∂L/∂h' + t, 'Holatga hissalar keladi: shu qadam javobi orqali va keyingi holat orqali.'], bz: (t) => ['δ' + t + ' xato', '$\\varphi\'(z)$ ga ko‘paytiramiz: ' + t + '-qadam xatosi.'], g: () => ['Gradiyentlar', 'Barcha vaqt qadamlari hissalari umumiy parametrlar gradiyentiga qo‘shiladi.'] },
    },
  };
  const Q = () => MC.rnnQ;

  /* ------------------------------------------------------------------ сцена */
  const splitId = (id) => {
    const [role, a, b] = id.split('.');
    return { role, a: +a, b: +b };
  };
  function scene(p, n = 0, vert = false) {
    const M = Q().modelOf(p, n);
    const d = M.dm;
    // время — вправо, слои — вверх; на узком экране время — вниз, слои — вправо
    const rows = Math.max(d.nH, d.nI, d.nO);
    const VT = (rows / 2 + Math.max(rows / 2, d.all ? 1.5 * d.nO : 0)) * VR + 2.1;
    const dx = DX + (d.all ? (d.nO - 1) * 2.4 : 0);
    // нейроны слоя: в глубину, а на узком экране — столбиком
    const at = (t, lv, dz = 0) => (vert ? [lv * 0.95, -t * VT + dz * VR, dz * 0.4] : [t * dx, lv, dz * DZ]);
    const depth = (i, len) => (len + 1) / 2 - i;
    const cells = [];
    const top = M.lin ? LV.o : LV.yh;
    const lossLv = top + 2.6;
    const push = (id, pos, t) => cells.push({ id, t, pos, w: CW, h: CH });
    for (const x of M.nodes) {
      const { role, a, b } = splitId(x.id);
      if (role === 'x') push(x.id, at(a, LV.x, depth(b, d.nI)), a);
      else if (role === 'z' || role === 'h') push(x.id, at(a, LV[role], depth(b, d.nH)), a);
      else if (role === 'o') push(x.id, at(a, LV.o, depth(b, d.nO)), a);
      else if (role === 'yh') push(x.id, at(a, top, depth(b, d.nO)), a);
      else if (role === 'y') {
        const q = at(a, top, depth(b, d.nO));
        push(x.id, vert ? [q[0], q[1] - d.nO * VR, q[2]] : [q[0] + 2.7 + (d.nO - 1) * 2.1, q[1], q[2]], a);
      } else if (role === 'Lt') push(x.id, at(a, lossLv), a);
      else if (role === 'L') push(x.id, d.all ? (vert ? at((d.T + 1) / 2, lossLv + 3) : at((d.T + 1) / 2, lossLv + 2.4)) : at(d.T, lossLv), d.all ? null : d.T);
    }
    // щит общих параметров: матрицы столбцом
    const mats = [['u', d.nH, d.nI], ['w', d.nH, d.nH], ['b', d.nH, 0], ['v', d.nO, d.nH], ['c', d.nO, 0]];
    const base = vert ? [-1, (d.nH / 2) * VR + 1.2] : [-DX * 1.15, 0];
    if (vert) {
      let x0 = base[0];
      const hMax = Math.max(d.nH, d.nO);
      mats.forEach(([r, n1, cols]) => {
        const cc = Math.max(1, cols);
        J(n1).forEach((i) => J(cc).forEach((j) => push(cols ? r + '.' + i + '.' + j : r + '.' + i, [x0 + (j - 1) * (CW + 0.15), base[1] + (hMax - i) * (CH + GAP), 0], null)));
        x0 += cc * (CW + 0.15) + 0.8;
      });
    } else {
      let y0 = -0.2;
      mats.forEach(([r, n1, cols]) => {
        const cc = Math.max(1, cols);
        J(n1).forEach((i) => J(cc).forEach((j) => push(cols ? r + '.' + i + '.' + j : r + '.' + i, [base[0] - (cc - j) * (CW + 0.15), y0 + (n1 - i) * (CH + GAP), 0], null)));
        y0 += n1 * (CH + GAP) + 0.55;
      });
    }
    const POS = Object.fromEntries(cells.map((c) => [c.id, c]));
    const edges = [];
    for (const x of M.nodes) {
      if (!x.in) continue;
      const wOf = new Map((x.pairs || []).map(([w, a]) => [a, w]));
      for (const a of x.in) {
        const par = M.BY[a].kind === 'param';
        edges.push({ a, b: x.id, w: wOf.get(a) || null, param: par });
      }
    }
    const frames = J(d.T).map((t) => {
      const zs = vert ? 1.2 : (d.nH - 1) / 2 * DZ + 1.6;
      const ey = vert ? ((d.nH - 1) / 2) * VR : 0;
      const lo = at(t, LV.z);
      const hi = at(t, LV.h);
      return { t, min: [Math.min(lo[0], hi[0]) - 1.7, Math.min(lo[1], hi[1]) - ey - 1.1, -zs], max: [Math.max(lo[0], hi[0]) + 1.7, Math.max(lo[1], hi[1]) + ey + 1.1, zs] };
    });
    const titles = J(d.T).map((t) => ({ t, pos: vert ? [LV.z, -t * VT + (rows / 2) * VR + 0.75, 0] : at(t, -1.9 - (d.nI - 1) * 0.6) }));
    const h0 = cells.length;
    J(d.nH).forEach((i) => { if (!POS['h.0.' + i]) push('h.0.' + i, at(0, LV.h, depth(i, d.nH)), 0); });
    if (cells.length > h0) cells.slice(h0).forEach((c) => { POS[c.id] = c; });
    const levels = Object.entries(TXT.ru.lv).filter(([k]) => k !== 'o' || !M.lin).map(([k]) => ({ key: k, pos: [-6.9, k === 'L' ? lossLv : k === 'yh' ? top : LV[k], 0] }));
    return { M, cells, POS, edges, frames, titles, levels, vert };
  }
  /** Прошлое и будущее величины: всё, от чего зависит id, и всё, на что влияет. */
  function path(M, id) {
    const walk = (next) => {
      const seen = new Set();
      const q = [id];
      while (q.length) for (const x of next(q.pop())) if (!seen.has(x)) { seen.add(x); q.push(x); }
      return seen;
    };
    return { back: walk((x) => M.BY[x].in || []), fwd: walk((x) => M.uses[x] || []) };
  }
  /** Слагаемые числа: [{ids, tex, va, vb, v, key}] — их сумма равна числу. Пусто, если число не сумма. */
  function terms(M, id, grad) {
    const x = M.BY[id];
    if (grad) {
      return (M.uses[id] || []).map((c) => {
        const va = M.bar[c];
        const vb = M.BY[c].d[id](M.g);
        return { ids: [c], tex: '\\frac{\\partial L}{\\partial ' + M.BY[c].tex + '}\\cdot\\frac{\\partial ' + M.BY[c].tex + '}{\\partial ' + x.tex + '}', va, vb, v: va * vb, key: M.BY[c].bar };
      });
    }
    if (x.pairs) {
      const T = x.pairs.map(([w, a]) => ({ ids: [w, a], tex: M.BY[w].tex + '\\cdot ' + M.BY[a].tex, va: M.g[w], vb: M.g[a], v: M.g[w] * M.g[a], key: M.BY[a].fw }));
      if (x.bias) T.push({ ids: [x.bias], tex: M.BY[x.bias].tex, va: M.g[x.bias], vb: null, v: M.g[x.bias], key: null });
      return T;
    }
    if (id === 'L' && M.dm.all) return x.in.map((a) => ({ ids: [a], tex: M.BY[a].tex, va: M.g[a], vb: null, v: M.g[a], key: M.BY[a].fw }));
    return [];
  }
  function passStages(p, n, phase, lang) {
    const X = (TXT[lang] || TXT.ru).st;
    const M = Q().modelOf(p, phase === 're' ? n + 1 : n);
    const d = M.dm;
    const ids = (r, t, k) => J(k).map((i) => r + '.' + t + '.' + i);
    const out = [];
    const add = (key, time, list, dur = 1.5) => {
      const [label, detail] = X[key](time);
      out.push({ key: key + time, label, detail, dur, ids: list.filter((q) => M.BY[q]), time });
    };
    if (phase === 'bw') {
      for (let t = d.T; t >= 1; t--) {
        if (d.outs.includes(t)) add('bo', t, ids(M.lin ? 'yh' : 'o', t, d.nO));
        add('bh', t, ids('h', t, d.nH));
        add('bz', t, ids('z', t, d.nH));
      }
      add('g', 0, M.nodes.filter((x) => x.kind === 'param').map((x) => x.id), 2);
      return out;
    }
    for (let t = 1; t <= d.T; t++) {
      add('x', t, ids('x', t, d.nI));
      add('z', t, ids('z', t, d.nH));
      add('h', t, ids('h', t, d.nH));
      if (d.outs.includes(t)) add('o', t, ids('o', t, d.nO).concat(ids('yh', t, d.nO)));
    }
    add('L', 0, d.outs.map((t) => 'Lt.' + t).concat(['L']), 2);
    return out;
  }
  /** Углы клеток — для вписывания в кадр. */
  const corners = (list) => list.flatMap((c) => [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [c.pos[0] + (sx * c.w) / 2, c.pos[1] + (sy * c.h) / 2, c.pos[2]])));

  /** Чем отличается вид ячейки: ADAPT.<kind> = {scene, terms, passStages, own(d) — сколько было бы своих параметров, txt?}. */
  const ADAPT = {
    rnn: { scene, terms, passStages, own: (d) => d.nPar + (d.T - 1) * (d.nH * d.nI + d.nH * d.nH + d.nH) + (d.outs.length - 1) * (d.nO * d.nH + d.nO) },
  };
  const isState = (id) => /^[hc]\./.test(id);

  /* ------------------------------------------------------------------ блок в карточке */
  const YAW = { d3: 0.6, front: 0 };
  const PITCH = { d3: 0.32, front: 0 };
  function mount(p, o = {}) {
    const A = p && ADAPT[p.kind];
    if (!A || o.exam || !root.document) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = Object.assign({}, TXT[lang] || TXT.ru, A.txt ? A.txt(lang) : null);
    const G = o.G || MC.rnnTrainer._pure;
    const V = MC.rnnViews;
    const d = MC.nnArch[p.kind].dims(p[p.kind]);
    const pref = Object.assign({ open: false, view: 'd3' }, MC.storage.get('rnn-3d', {}) || {});
    if (!YAW[pref.view] && pref.view !== 'front') pref.view = 'd3';
    const save = () => MC.storage.set('rnn-3d', pref);
    const st = { phase: 'fw', n: 0, time: null, sel: null, term: null, pass: null, wide: true };
    const U = () => Math.max(1, G.updatesOf(p));
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : v && Math.abs(v) < 0.001 ? 5 : 3);
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const S = (tag, a, ...ch) => MC.svg(tag, a, ...ch);

    const el = H('details', { class: 'nn-sheet cn-3d rn-3d' });
    if (pref.open) el.open = true;
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)));
    const seg = (label, list, cur, on) => H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': label }, list.map(([k, t]) => {
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur) }, t);
      b.addEventListener('click', () => on(k));
      return b;
    }));
    const segBox = H('div', { class: 'nn-fig-ctl c3-bar' });
    const crumbs = H('nav', { class: 'c3-crumbs', 'aria-label': X.level });
    const chips = H('div', { class: 'c3-chips', role: 'group', 'aria-label': X.steps });
    const svg = S('svg', { class: 'c3-svg', tabindex: '0', role: 'group', 'aria-label': X.title + '. ' + X.keys });
    const lvl = H('span', { class: 'c3-lvl' });
    const tip = H('div', { class: 'c3-tip', hidden: '' });
    const hint = H('div', { class: 'c3-hint', hidden: '' }, X.drag);
    const ib = (icon, t, fn) => {
      const b = H('button', { type: 'button', class: 'icon-btn c3-ib', title: t, 'aria-label': t }, MC.ui.icon(icon));
      b.addEventListener('click', fn);
      return b;
    };
    const zoom = H('div', { class: 'c3-zoom' }, ib('plus', X.plus, () => dolly(0.8)), ib('minus', X.minus, () => dolly(1.25)), ib('reset', X.home, () => goto(null, null)));
    const views = H('div', { class: 'c3-views', role: 'radiogroup' }, Object.entries(X.views).map(([k, t]) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-v': k, 'aria-checked': String(pref.view === k) }, t);
      b.addEventListener('click', () => {
        pref.view = k;
        save();
        views.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.v === k)));
        fly(home());
      });
      return b;
    }));
    const legend = H('div', { class: 'c3-legend', 'aria-hidden': 'true' }, H('span', { class: 'c3-lg-bar' }), H('span', { class: 'c3-lg-t' }, H('span', null, '−'), H('span', null, '0'), H('span', null, '+')), H('span', { class: 'c3-lg-u' }, H('i', { class: 'c3-lg-q' }, '?'), X.unk));
    const stage = H('div', { class: 'c3-stage' }, svg, lvl, zoom, views, legend, tip, hint);
    const passBox = H('div', { class: 'c3-pass', hidden: '' });
    const panel = H('div', { class: 'c3-panel', 'aria-live': 'polite' });
    const box = H('div', { class: 'c3-box nn-sheet-in' }, segBox, crumbs, chips, stage, passBox, panel, H('p', { class: 'c3-keys' }, X.keys));
    el.append(box);
    const insp = V.inspector(p, o);
    const fs = MC.anim && MC.anim.fullscreen ? MC.anim.fullscreen(box, { onchange: () => { size(); fly(home(), true); } }) : null;
    if (fs) zoom.append(fs.button);

    let SC = null;
    let W = 720;
    let Hh = 480;
    let cam = { tx: 0, ty: 0, tz: 0, yaw: 0.5, pitch: 0.3, dist: 90, fov: FOV };
    let anim = null;
    let known = () => true;
    let PT = null; // путь выбранной величины
    let tl = null;

    const netN = () => (st.phase === 're' ? st.n + 1 : st.n);
    const grad = () => st.phase === 'bw';
    function size() {
      W = stage.clientWidth || 720;
      Hh = stage.clientHeight || 480;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
    }
    function build() {
      known = V.knownFn(p, o.mode, lang);
      SC = A.scene(p, netN(), W < 560);
      PT = st.sel ? path(SC.M, st.sel) : null;
    }
    /** Камера уровня: вся сеть, шаг времени или соседи выбранной величины (весь путь — st.wide). */
    function home() {
      let list = SC.cells;
      if (st.sel) {
        const near = new Set([st.sel, ...(SC.M.BY[st.sel].in || []), ...(SC.M.uses[st.sel] || [])]);
        list = st.wide ? SC.cells : SC.cells.filter((c) => near.has(c.id));
      } else if (st.time != null) list = SC.cells.filter((c) => c.t === st.time || (c.t === st.time - 1 && isState(c.id)));
      const pts = corners(list);
      SC.titles.forEach((q) => { if (!st.sel && (st.time == null || st.time === q.t)) pts.push(q.pos); });
      return C3.fitCam(pts, (YAW[pref.view] || 0) * (SC.vert ? 0.6 : 1), PITCH[pref.view] || 0, W, Hh, FOV);
    }
    function fly(to, now) {
      if (anim) root.cancelAnimationFrame(anim);
      anim = null;
      if (now || reduce) {
        cam = to;
        paint();
        return;
      }
      const from = Object.assign({}, cam);
      const t0 = root.performance.now();
      const tick = (t) => {
        const e0 = Math.min(1, (t - t0) / 520);
        const e = 1 - (1 - e0) ** 3;
        for (const k of Object.keys(to)) cam[k] = k === 'dist' ? from.dist * (to.dist / from.dist) ** e : from[k] + (to[k] - from[k]) * e;
        paint();
        anim = e0 < 1 && el.isConnected ? root.requestAnimationFrame(tick) : null;
      };
      anim = root.requestAnimationFrame(tick);
    }
    function dolly(k) {
      if (anim) root.cancelAnimationFrame(anim);
      cam.dist = Math.max(12, Math.min(900, cam.dist * k));
      paint();
    }
    const fx = (v) => v.toFixed(1);
    const poly = (pts) => pts.map((q) => fx(q.x) + ',' + fx(q.y)).join(' ');
    function paint() {
      const P = C3.projector(cam, W, Hh);
      const M = SC.M;
      const g = grad();
      const out = [];
      const active = st.term ? new Set(st.term.ids.concat(st.sel)) : st.pass ? new Set(st.pass.ids) : null;
      const near = st.sel ? new Set([st.sel, ...PT.back, ...PT.fwd]) : null;
      const dimmed = (c) => (active ? !active.has(c.id) && !(near && near.has(c.id) && !st.pass) : near ? !near.has(c.id) : st.time != null ? c.t !== st.time && !(c.t === st.time - 1 && isState(c.id)) && c.t != null : false);
      // рамка «ячейка» каждого шага времени
      SC.frames.forEach((f) => {
        const q = [[f.min[0], f.min[1], f.min[2]], [f.max[0], f.min[1], f.min[2]], [f.max[0], f.max[1], f.min[2]], [f.min[0], f.max[1], f.min[2]]].map(P);
        const w = [[f.min[0], f.min[1], f.max[2]], [f.max[0], f.min[1], f.max[2]], [f.max[0], f.min[1], f.min[2]], [f.min[0], f.min[1], f.min[2]]].map(P);
        if (q.concat(w).some((z) => z.z < 0.4)) return;
        out.push(S('polygon', { class: 'rn3-fr', points: poly(q) }), S('polygon', { class: 'rn3-fr floor', points: poly(w) }));
      });
      // связи
      for (const e of SC.edges) {
        const on = active ? active.has(e.a) && (active.has(e.b) || e.b === st.sel) || (st.pass && active.has(e.b)) : near && near.has(e.a) && near.has(e.b);
        if (e.param && !(on && (e.a === st.sel || e.b === st.sel || (st.pass && g)))) continue;
        const a = P(SC.POS[e.a].pos);
        const b = P(SC.POS[e.b].pos);
        if (a.z < 0.4 || b.z < 0.4) continue;
        let cls = 'c3-ray';
        if (on) cls += e.param ? ' param' : g ? ' bw' : ' pass';
        else cls += e.w ? (M.g[e.w] >= 0 ? ' wpos' : ' wneg') : ' flat';
        const width = e.w ? 0.8 + 1.6 * Math.min(1.4, Math.abs(M.g[e.w])) : 1;
        const from = g ? b : a;
        const to = g ? a : b;
        out.push(S('line', { class: cls, x1: fx(from.x), y1: fx(from.y), x2: fx(to.x), y2: fx(to.y), style: 'stroke-width:' + fx(on ? width + 0.8 : width) + ((near || active) && !on ? ';opacity:.12' : '') }));
      }
      // клетки: дальние раньше ближних
      const eye = C3.eyeOf(cam);
      const scale = {};
      const val = (c) => V.valueOf(M, c.id, g && M.BY[c.id].role !== 'x' && M.BY[c.id].role !== 'y');
      SC.cells.forEach((c) => {
        const r = c.id.split('.')[0];
        scale[r] = Math.max(scale[r] || 1e-9, Math.abs(val(c).v));
      });
      const order = SC.cells.map((c) => ({ c, z: (c.pos[0] - eye[0]) ** 2 + (c.pos[1] - eye[1]) ** 2 + (c.pos[2] - eye[2]) ** 2 })).sort((a, b) => b.z - a.z);
      for (const { c } of order) {
        const [x, y, z] = c.pos;
        const f = [[x - c.w / 2, y - c.h / 2, z], [x + c.w / 2, y - c.h / 2, z], [x + c.w / 2, y + c.h / 2, z], [x - c.w / 2, y + c.h / 2, z]];
        const F = f.map(P);
        if (F.some((q) => q.z < 0.4)) continue;
        const Bk = f.map((q) => P([q[0], q[1], q[2] - TH]));
        const q = val(c);
        const show = known(q.key);
        const cls = ['c3-cell', !show ? 'unk' : q.v > 0 ? 'pos' : q.v < 0 ? 'neg' : ''];
        if (c.id === st.sel) cls.push('sel');
        else if (active && active.has(c.id)) cls.push('rel');
        else if (near && near.has(c.id)) cls.push('rel');
        const grp = S('g', { class: 'c3-sl' + (dimmed(c) ? ' dim' : '') });
        // боковые грани, повёрнутые к зрителю
        const side = (i, j, v) => S('polygon', { class: 'c3-side' + (v ? ' v' : ''), points: poly([F[i], F[j], Bk[j], Bk[i]]) });
        if (eye[1] > y + c.h / 2) grp.append(side(3, 2));
        if (eye[1] < y - c.h / 2) grp.append(side(0, 1));
        if (eye[0] > x + c.w / 2) grp.append(side(1, 2, true));
        if (eye[0] < x - c.w / 2) grp.append(side(0, 3, true));
        grp.append(S('polygon', { class: cls.filter(Boolean).join(' '), points: poly(F), 'data-id': c.id, style: '--a:' + (show ? Math.min(1, Math.abs(q.v) / scale[c.id.split('.')[0]]) : 0).toFixed(3) }));
        const mid = P([x, y, z]);
        const wpx = Math.abs(F[1].x - F[0].x);
        const fit = (t) => Math.min(mid.s * 0.62, (wpx / Math.max(4, t.length)) * 1.5);
        let text = show ? fmt(q.v) : '?';
        // тесная клетка — на знак короче, чем совсем без числа
        if (show && fit(text) < 6.5 && Math.abs(q.v) >= 0.01) text = G.num(q.v, lang, 2);
        const fz = fit(text);
        if (fz >= 5.8) grp.append(S('text', { class: 'c3-num' + (show ? '' : ' unk'), x: fx(mid.x), y: fx(mid.y), 'font-size': fx(fz) }, text));
        // имя величины — над клеткой
        const nm = M.BY[c.id].nm;
        const nz = Math.min(13, mid.s * 0.5);
        const T0 = P([x, y + c.h / 2, z]);
        if (nz >= 6.2) grp.append(S('text', { class: 'c3-ldim', x: fx(T0.x), y: fx(T0.y - nz * 0.45), 'font-size': fx(nz) }, (g && !/^(L|[xy]\..*)$/.test(c.id) ? '∂' : '') + nm.b,
          nm.sup ? S('tspan', { dy: fx(-nz * 0.35), 'font-size': fx(nz * 0.75) }, nm.sup) : '', nm.sub ? S('tspan', { dy: fx(nz * (nm.sup ? 0.6 : 0.25)), 'font-size': fx(nz * 0.75) }, nm.sub) : ''));
        out.push(grp);
      }
      // подписи шагов времени и слоёв
      SC.titles.forEach((q) => {
        const a = P(q.pos);
        const t = S('text', { class: 'c3-ltitle' + (st.time === q.t ? ' on' : ''), x: fx(a.x), y: fx(a.y), 'data-t': String(q.t), style: 'pointer-events:auto;cursor:pointer' }, X.step(q.t));
        if (a.z > 0.4) out.push(t);
      });
      if (!st.sel && st.time == null && !SC.vert && W >= 700) {
        SC.levels.forEach((q) => {
          const a = P(q.pos);
          // выше 44 px — строка «Уровень»
          if (a.z > 0.4 && a.x < W - 60) out.push(S('text', { class: 'c3-ldim', x: fx(a.x), y: fx(Math.max(44, a.y)), 'font-size': '12', style: 'text-anchor:start' }, X.lv[q.key]));
        });
      }
      svg.replaceChildren(...out);
      lvl.textContent = X.level + ': ' + X.levels[st.sel ? 2 : st.time != null ? 1 : 0];
    }

    function drawBars() {
      segBox.replaceChildren(seg(X.title, ['fw', 'bw', 're'].map((k) => [k, X.phase[k]]), st.phase, (k) => { stopPass(); st.phase = k; st.term = null; draw(); }));
      if (U() > 1) segBox.append(seg(X.iter, J(U()).map((k) => [k - 1, X.iterN(k - 1)]), st.n, (k) => { stopPass(); st.n = k; draw(); }));
      const b = H('button', { type: 'button', class: 'c3-tog', 'aria-pressed': String(!passBox.hidden) }, MC.ui.icon('play'), X.pass);
      b.addEventListener('click', () => (passBox.hidden ? startPass() : (stopPass(), draw())));
      segBox.append(H('div', { class: 'c3-togs' }, b));
      const crumb = (label, on, cur) => {
        const c = H('button', { type: 'button', class: 'c3-crumb' + (cur ? ' cur' : ''), 'aria-current': cur ? 'step' : null }, label);
        if (!cur) c.addEventListener('click', on);
        return c;
      };
      const items = [crumb(X.root, () => goto(null, null), st.time == null && !st.sel)];
      if (st.time != null) items.push(crumb(X.step(st.time), () => goto(st.time, null), !st.sel));
      if (st.sel) {
        const nm = SC.M.BY[st.sel].nm;
        items.push(crumb((grad() ? '∂L/∂' : '') + nm.b + (nm.sup ? ' ' + nm.sup : '') + (nm.sub ? ' ' + nm.sub : ''), () => {}, true));
      }
      crumbs.replaceChildren(...items.flatMap((x, i) => (i ? [H('span', { class: 'c3-sep', 'aria-hidden': 'true' }, '›'), x] : [x])));
      chips.replaceChildren(...J(d.T).map((t) => {
        const c = H('button', { type: 'button', class: 'c3-chip', 'aria-pressed': String(st.time === t) }, X.step(t));
        c.addEventListener('click', () => goto(st.time === t && !st.sel ? null : t, null));
        return c;
      }));
    }
    function drawPanel() {
      const parts = [];
      if (!st.sel) {
        if (st.time == null) {
          const cellPar = d.nPar;
          parts.push(H('p', null, X.about(d.T, cellPar, A.own(d))), H('p', null, X.how));
        } else parts.push(H('h4', null, X.step(st.time)), H('p', null, MC.fig.rich(X.stepP[grad() ? 'bw' : 'fw'])));
      } else {
        const tm = A.terms(SC.M, st.sel, grad());
        const acts = H('div', { class: 'c3-acts' });
        const w = MC.ui.button(st.wide ? X.near : X.path, { small: true, icon: 'links' });
        w.addEventListener('click', () => { st.wide = !st.wide; drawPanel(); fly(home()); });
        acts.append(w);
        parts.push(H('p', { class: 'c3-chain' }, X.dep(PT.back.size) + ' · ' + X.inf(PT.fwd.size)), acts);
        if (tm.length > 1) {
          const ok = tm.every((x) => known(x.key)) && known(V.valueOf(SC.M, st.sel, grad()).key);
          parts.push(H('h4', null, X.sum), H('p', { class: 'c3-muted' }, X.sumHint));
          parts.push(H('div', { class: 'table-wrap' }, H('table', { class: 'data c3-tab' }, H('thead', null, H('tr', null, X.th.map((h) => H('th', null, h)))),
            H('tbody', null, tm.map((x, i) => {
              const b = H('button', { type: 'button', class: 'c3-link', 'aria-pressed': String(!!st.term && st.term.i === i) }, MC.fig.rich('$' + x.tex + '$'));
              b.addEventListener('click', () => setTerm(tm, st.term && st.term.i === i ? null : i));
              return H('tr', null, H('td', null, b), H('td', null, ok ? fmt(x.va) + (x.vb == null ? '' : ' · ' + (x.vb < 0 ? '(' + fmt(x.vb) + ')' : fmt(x.vb))) : '?'), H('td', null, ok ? fmt(x.v) : '?'));
            })))));
          if (st.term) parts.push(H('p', { class: 'c3-term c3-run' }, X.run(st.term.i + 1, tm.length, ok ? fmt(tm.slice(0, st.term.i + 1).reduce((a, x) => a + x.v, 0)) : '?')));
          const nx = MC.ui.button(X.add, { small: true, icon: 'step' });
          nx.addEventListener('click', () => setTerm(tm, st.term && st.term.i < tm.length - 1 ? st.term.i + 1 : 0));
          acts.append(nx);
        }
        insp.render(st.sel, st.n, st.phase, (id) => (id ? select(id) : goto(st.time, null)));
        parts.push(insp.el);
      }
      panel.replaceChildren(...parts);
    }
    function setTerm(tm, i) {
      st.term = i == null ? null : { i, ids: tm[i].ids };
      drawPanel();
      paint();
    }
    function draw(keepCam) {
      if (!el.open) return;
      st.n = Math.min(st.n, U() - 1);
      size();
      build();
      drawBars();
      drawPanel();
      if (keepCam) paint();
      else fly(home());
    }
    function goto(time, sel) {
      stopPass();
      st.time = time;
      st.sel = sel;
      st.term = null;
      st.wide = true;
      draw();
    }
    function select(id) {
      const c = SC.POS[id];
      goto(c && c.t ? c.t : null, id);
    }
    function up() {
      if (st.sel) goto(st.time, null);
      else if (st.time != null) goto(null, null);
    }
    // ---- проход по времени
    function startPass() {
      st.sel = null;
      st.time = null;
      st.term = null;
      passBox.hidden = false;
      const stages = A.passStages(p, st.n, st.phase, lang);
      if (tl) tl.pause();
      tl = MC.anim.timeline({
        host: passBox, keyHost: passBox, autoplay: false, stages,
        paint: (sx) => {
          const x = stages[sx.index];
          if (!x || passBox.hidden || (st.pass && st.pass.key === x.key)) return;
          st.pass = x;
          paint();
        },
      });
      passBox.replaceChildren(tl.el);
      draw();
      if (reduce) tl.seek(0);
      else tl.play(true);
    }
    function stopPass() {
      if (tl) tl.pause();
      passBox.hidden = true;
      st.pass = null;
    }
    // ---- мышь, палец, клавиши
    const ptr = new Map();
    let moved = 0;
    let armed = false;
    const pan = (dx, dy) => {
      const { r, u } = C3.basis(cam);
      const k = (cam.dist * Math.tan(FOV / 2) * 2) / Hh;
      ['tx', 'ty', 'tz'].forEach((a, i) => { cam[a] += (-dx * r[i] + dy * u[i]) * k; });
    };
    const hit = (e) => e.target && e.target.getAttribute && (e.target.getAttribute('data-id') || (e.target.getAttribute('data-t') ? 't' + e.target.getAttribute('data-t') : null));
    svg.addEventListener('contextmenu', (e) => e.preventDefault());
    let pressed = null;
    svg.addEventListener('pointerdown', (e) => {
      armed = true;
      hint.hidden = true;
      if (!ptr.size) { moved = 0; pressed = hit(e); }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      const was = ptr.get(e.pointerId);
      if (!was) {
        const id = hit(e);
        if (!id || id[0] === 't' || !SC.M.BY[id]) { tip.hidden = true; return; }
        const x = SC.M.BY[id];
        const q = V.valueOf(SC.M, id, grad() && x.role !== 'x' && x.role !== 'y');
        const r = stage.getBoundingClientRect();
        tip.replaceChildren(H('b', null, (grad() && x.role !== 'x' && x.role !== 'y' && id !== 'L' ? '∂L/∂' : '') + x.nm.b + (x.nm.sup ? '^' + x.nm.sup + ' ' : '') + (x.nm.sub || '') + ' = ' + (known(q.key) ? fmt(q.v) : '?')));
        tip.hidden = false;
        tip.style.left = Math.min(e.clientX - r.left + 12, W - 130) + 'px';
        tip.style.top = Math.max(4, e.clientY - r.top - 34) + 'px';
        return;
      }
      const dx = e.clientX - was.x;
      const dy = e.clientY - was.y;
      if (ptr.size === 2) {
        const other = [...ptr].find(([k]) => k !== e.pointerId)[1];
        const d0 = Math.hypot(was.x - other.x, was.y - other.y);
        const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (d0 > 0 && d1 > 0) cam.dist = Math.max(12, Math.min(900, cam.dist * (d0 / d1)));
        pan(dx / 2, dy / 2);
        moved += 10;
      }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptr.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved < 5) return;
        if (anim) root.cancelAnimationFrame(anim);
        if (e.shiftKey || e.buttons === 2 || e.buttons === 4) pan(dx, dy);
        else {
          cam.yaw -= dx * 0.008;
          cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + dy * 0.008));
        }
      }
      tip.hidden = true;
      paint();
    });
    const release = (e) => {
      if (!ptr.delete(e.pointerId) || ptr.size) return;
      if (moved >= 5 || e.type !== 'pointerup') return;
      if (!pressed) { up(); return; }
      if (pressed[0] === 't' && /^t\d+$/.test(pressed)) goto(+pressed.slice(1), null);
      else if (pressed === st.sel) up();
      else select(pressed);
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
    svg.addEventListener('pointerleave', () => { tip.hidden = true; });
    stage.addEventListener('mouseleave', () => { armed = false; });
    svg.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey && !armed) {
        hint.hidden = false;
        root.clearTimeout(hint._t);
        hint._t = root.setTimeout(() => { hint.hidden = true; }, 1400);
        return;
      }
      e.preventDefault();
      dolly(Math.exp(e.deltaY * 0.0014));
    }, { passive: false });
    svg.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      const rot = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[k];
      if (rot) {
        cam.yaw += rot[0];
        cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + rot[1]));
        paint();
      } else if (k === '+' || k === '=') dolly(0.85);
      else if (k === '-') dolly(1.18);
      else if (k === '0') goto(null, null);
      else if (k === 'Escape' && (st.sel || st.time != null)) up();
      else if (/^[fа]$/i.test(k) && fs) fs.toggle();
      else return;
      e.preventDefault();
    });
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      save();
      if (el.open) {
        size();
        build();
        cam = home();
        draw(true);
      } else stopPass();
    });
    let ro = null;
    let lw = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = stage.clientWidth;
        if (!el.open || Math.abs(w - lw) < 4) return;
        lw = w;
        size();
        build();
        fly(home(), true);
      });
      ro.observe(stage);
    }
    return {
      el,
      update: (key) => {
        const q = V.phaseOfKey(key, U());
        if (q && q.phase !== 'up' && !st.sel) { st.phase = q.phase; st.n = Math.min(q.t, U() - 1); }
        if (el.open) draw(true);
      },
      destroy: () => { stopPass(); if (ro) ro.disconnect(); if (anim) root.cancelAnimationFrame(anim); },
    };
  }

  MC.rnn3D = { CAM: { FOV, YAW, PITCH }, scene, path, terms, passStages, corners, mount, TXT, ADAPT };
})(typeof window !== 'undefined' ? window : globalThis);
