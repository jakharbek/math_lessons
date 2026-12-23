/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» — 3D-модель ячеек LSTM и GRU (MC.gated3D).
 *
 * Сцена для общего окна MC.rnn3D (net3d.js: камера, мышь, панель, «Проход по времени»): время идёт вправо, в каждом моменте —
 * одна и та же ячейка. Внизу вход, над ним вентили (сумма a, над ней доля g), сверху дорога состояния: у LSTM — память c,
 * у GRU — само состояние h. Ответ выходит из ячейки вниз. Нейроны уходят в глубину, общие параметры — щитом слева.
 * Уже 560 px время идёт вниз, вентили стоят рядом, нейроны — столбиком.
 *
 * Чистая часть (tests/js/gatedtrainer.test.js): scene(p, n, vert), terms(M, id, grad), passStages(p, n, phase, lang) — та же
 * форма, что у MC.rnn3D. Подключение — MC.rnn3D.ADAPT.lstm и .gru.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const D3 = MC.rnn3D;
  const { tr3, L3, CELL, GATE } = MC.gated;
  const J = (k) => Array.from({ length: k }, (_, i) => i + 1);
  const CW = 2.1;
  const CH = 1.2;
  const CX = 2.9; // между столбцами ячейки
  const DZ = 4; // между числами одного слоя в глубину
  const DH = 5.4; // между нейронами ячейки: второй стоит между строк первого, имена не закрыты
  const VR = 1.95; // между строками, когда нейроны стоят столбиком
  // место величины в ячейке: [столбец, высота]
  const PLACE = {
    lstm: { af: [0, 3.9], f: [0, 6.8], ai: [1, 3.9], i: [1, 6.8], ac: [0, 10], k: [0, 12.9], ao: [1, 10], o: [1, 12.9], c: [2.1, 16.1], h: [2.1, 6.8] },
    gru: { ar: [0, 3.9], r: [0, 6.8], az: [1, 3.9], z: [1, 6.8], m: [0, 10], ah: [1, 10], k: [1, 12.9], h: [2.1, 16.1] },
  };
  // узкий экран: [столбец, этаж]
  const VPLACE = {
    lstm: { cols: 5, af: [1, 0], f: [1, 1], ai: [2, 0], i: [2, 1], ac: [3, 0], k: [3, 1], ao: [4, 0], o: [4, 1], c: [5, 0], h: [5, 1] },
    gru: { cols: 5, ar: [1, 0], r: [1, 1], m: [2, 1], ah: [3, 0], k: [3, 1], az: [4, 0], z: [4, 1], h: [5, 1] },
  };

  const TXT = {
    lstm: tr3({
      sub: ['ячейка LSTM в объёме: вентили, дорога памяти, пути градиента', 'the LSTM cell in space: gates, the memory road, gradient paths', 'LSTM yacheykasi fazoda: ventillar, xotira yo‘li, gradiyent yo‘llari'],
      lv: [{ x: 'вход x', a: 'суммы a', g: 'вентили f, i', a2: 'суммы a', g2: 'кандидат, вентиль o', top: 'память c' }, { x: 'input x', a: 'sums a', g: 'gates f, i', a2: 'sums a', g2: 'candidate, gate o', top: 'memory c' }, { x: 'kirish x', a: 'yig‘indilar a', g: 'f, i ventillar', a2: 'yig‘indilar a', g2: 'nomzod, o ventil', top: 'xotira c' }],
      stepP: [
        { fw: 'Вход и прошлое состояние идут во все четыре суммы. Верхняя дорога — память: старая умножается на вентиль забывания, кандидат — на входной вентиль, и они складываются. Состояние — часть памяти, которую открыл выходной вентиль.', bw: 'Градиент памяти приходит справа по верхней дороге: на ней только множитель $f$, без весов. Градиент состояния собирается из четырёх сумм следующего момента.' },
        { fw: 'The input and the past state go into all four sums. The upper road is the memory: the old one is multiplied by the forget gate, the candidate — by the input gate, and they are added. The state is the part of the memory opened by the output gate.', bw: 'The gradient of the memory comes from the right along the upper road: only the factor $f$ is there, no weights. The gradient of the state is collected from the four sums of the next moment.' },
        { fw: 'Kirish va o‘tgan holat to‘rttala yig‘indiga boradi. Yuqori yo‘l — xotira: eskisi unutish ventiliga, nomzod kirish ventiliga ko‘paytiriladi va qo‘shiladi. Holat — xotiraning chiqish ventili ochgan qismi.', bw: 'Xotira gradiyenti o‘ngdan yuqori yo‘l bo‘ylab keladi: unda faqat $f$ ko‘paytuvchi bor, vaznlar yo‘q. Holat gradiyenti keyingi vaqtning to‘rtta yig‘indisidan yig‘iladi.' }],
    }),
    gru: tr3({
      sub: ['ячейка GRU в объёме: вентили, дорога состояния, пути градиента', 'the GRU cell in space: gates, the state road, gradient paths', 'GRU yacheykasi fazoda: ventillar, holat yo‘li, gradiyent yo‘llari'],
      lv: [{ x: 'вход x', a: 'суммы a', g: 'вентили r, z', a2: 'прошлое m, сумма', g2: 'кандидат', top: 'состояние h' }, { x: 'input x', a: 'sums a', g: 'gates r, z', a2: 'past m, sum', g2: 'candidate', top: 'state h' }, { x: 'kirish x', a: 'yig‘indilar a', g: 'r, z ventillar', a2: 'o‘tmish m, yig‘indi', g2: 'nomzod', top: 'holat h' }],
      stepP: [
        { fw: 'Вентиль сброса приглушает прошлое для кандидата. Верхняя дорога — состояние: доля $1 - z$ старого проходит прямо, доля $z$ берётся от кандидата.', bw: 'Градиент состояния приходит справа четырьмя путями. Прямой — верхняя дорога, на ней только множитель $1 - z$, без весов.' },
        { fw: 'The reset gate damps the past for the candidate. The upper road is the state: a share $1 - z$ of the old one goes straight through, a share $z$ is taken from the candidate.', bw: 'The gradient of the state comes from the right along four paths. The direct one is the upper road: only the factor $1 - z$ is there, no weights.' },
        { fw: 'Tashlash ventili nomzod uchun o‘tmishni susaytiradi. Yuqori yo‘l — holat: eskisining $1 - z$ ulushi to‘g‘ri o‘tadi, $z$ ulush nomzoddan olinadi.', bw: 'Holat gradiyenti o‘ngdan to‘rt yo‘l bilan keladi. To‘g‘risi — yuqori yo‘l: unda faqat $1 - z$ ko‘paytuvchi bor, vaznlar yo‘q.' }],
    }),
  };
  const ST = tr3({
    x: [(t) => ['Вход, момент ' + t, 'В момент ' + t + ' приходит новый вход. Он пойдёт во все суммы ячейки.'], (t) => ['Input, time ' + t, 'A new input arrives at time ' + t + '. It goes into all the sums of the cell.'], (t) => [t + '-vaqt kirishi', t + '-vaqtda yangi kirish keladi. U yacheykaning barcha yig‘indilariga boradi.']],
    g: [(t, a) => ['Вентили, момент ' + t, a + ': взвешенная сумма входа и прошлого состояния, затем сигмоида. Получается доля от 0 до 1.'], (t, a) => ['Gates, time ' + t, a + ': a weighted sum of the input and the past state, then the sigmoid. The result is a share from 0 to 1.'], (t, a) => [t + '-vaqt ventillari', a + ': kirish va o‘tgan holatning vaznli yig‘indisi, keyin sigmoida. 0 dan 1 gacha ulush chiqadi.']],
    k: [{ lstm: (t) => ['Кандидат, момент ' + t, 'Та же сумма со своими весами, но через $\\tanh$: что предлагается записать в память.'], gru: (t) => ['Кандидат, момент ' + t, 'Прошлое умножается на вентиль сброса, затем сумма и $\\tanh$: предложение нового состояния.'] }, { lstm: (t) => ['Candidate, time ' + t, 'The same kind of sum with its own weights, but through $\\tanh$: what is offered for writing into the memory.'], gru: (t) => ['Candidate, time ' + t, 'The past is multiplied by the reset gate, then the sum and $\\tanh$: a proposal of the new state.'] }, { lstm: (t) => [t + '-vaqt nomzodi', 'O‘z vaznlari bilan o‘sha yig‘indi, lekin $\\tanh$ orqali: xotiraga nima yozish taklif qilinadi.'], gru: (t) => [t + '-vaqt nomzodi', 'O‘tmish tashlash ventiliga ko‘paytiriladi, keyin yig‘indi va $\\tanh$: yangi holat taklifi.'] }],
    c: [(t) => ['Память c' + t, 'Старая память, умноженная на вентиль забывания, плюс кандидат, умноженный на входной вентиль.'], (t) => ['The memory c' + t, 'The old memory times the forget gate plus the candidate times the input gate.'], (t) => ['c' + t + ' xotira', 'Unutish ventiliga ko‘paytirilgan eski xotira plyus kirish ventiliga ko‘paytirilgan nomzod.']],
    h: [{ lstm: (t) => ['Состояние h' + t, 'Выходной вентиль открывает часть памяти: $o \\cdot \\tanh c$.'], gru: (t) => ['Состояние h' + t, 'Доля $1 - z$ старого состояния и доля $z$ кандидата.'] }, { lstm: (t) => ['The state h' + t, 'The output gate opens a part of the memory: $o \\cdot \\tanh c$.'], gru: (t) => ['The state h' + t, 'A share $1 - z$ of the old state and a share $z$ of the candidate.'] }, { lstm: (t) => ['h' + t + ' holat', 'Chiqish ventili xotiraning bir qismini ochadi: $o \\cdot \\tanh c$.'], gru: (t) => ['h' + t + ' holat', 'Eski holatning $1 - z$ ulushi va nomzodning $z$ ulushi.'] }],
    o: [(t) => ['Ответ', 'Ответ читается из состояния момента ' + t + ' через $V$ и $b^{y}$.'], (t) => ['The answer', 'The answer is read from the state of time ' + t + ' through $V$ and $b^{y}$.'], (t) => ['Javob', 'Javob ' + t + '-vaqt holatidan $V$ va $b^{y}$ orqali o‘qiladi.']],
    L: [() => ['Потери', 'Ответы сравниваются с верными.'], () => ['The loss', 'The answers are compared with the correct ones.'], () => ['Yo‘qotish', 'Javoblar to‘g‘rilari bilan solishtiriladi.']],
    bo: [(t) => ['Ошибка выхода', 'Обратный путь начинается с $\\delta^{y}$ в момент ' + t + '.'], (t) => ['The output error', 'The way back starts from $\\delta^{y}$ at time ' + t + '.'], (t) => ['Chiqish xatosi', 'Orqaga yo‘l ' + t + '-vaqtdagi $\\delta^{y}$ dan boshlanadi.']],
    bh: [{ lstm: (t) => ['Градиенты h' + t + ' и c' + t, 'К состоянию приходят вклады от ответа и от сумм следующего момента, к памяти — от состояния и по верхней дороге.'], gru: (t) => ['Градиент h' + t, 'Вклады приходят от ответа, от вентилей и кандидата следующего момента и по верхней дороге.'] }, { lstm: (t) => ['Gradients of h' + t + ' and c' + t, 'The state gets contributions from the answer and from the sums of the next moment, the memory — from the state and along the upper road.'], gru: (t) => ['The gradient of h' + t, 'Contributions come from the answer, from the gates and the candidate of the next moment and along the upper road.'] }, { lstm: (t) => ['h' + t + ' va c' + t + ' gradiyentlari', 'Holatga hissalar javobdan va keyingi vaqt yig‘indilaridan, xotiraga esa holatdan va yuqori yo‘l bo‘ylab keladi.'], gru: (t) => ['h' + t + ' gradiyenti', 'Hissalar javobdan, keyingi vaqt ventillari va nomzodidan hamda yuqori yo‘l bo‘ylab keladi.'] }],
    be: [(t) => ['Ошибки вентилей, момент ' + t, 'Градиент проходит через вентили и кандидата к их суммам: это δ каждого вентиля.'], (t) => ['Errors of the gates, time ' + t, 'The gradient passes through the gates and the candidate to their sums: these are the δ of every gate.'], (t) => [t + '-vaqt ventillari xatolari', 'Gradiyent ventillar va nomzod orqali ularning yig‘indilariga o‘tadi: bular har bir ventilning δ si.']],
    p: [() => ['Градиенты параметров', 'Вклады всех моментов складываются в градиенты общих параметров.'], () => ['Gradients of the parameters', 'The contributions of all moments add up into the gradients of the shared parameters.'], () => ['Parametrlar gradiyentlari', 'Barcha vaqtlarning hissalari umumiy parametrlar gradiyentlariga qo‘shiladi.']],
  });

  function scene(p, n = 0, vert = false) {
    const M = MC.gatedQ.modelOf(p, n);
    const kind = p.kind;
    const C = CELL[kind];
    const d = M.dm;
    const cells = [];
    const POS = {};
    const push = (id, pos, t) => {
      if (POS[id] || !(M.BY[id] || /\.0\./.test(id))) return;
      const c = { id, t, pos, w: CW, h: CH };
      cells.push(c);
      POS[id] = c;
    };
    const depth = (i, len) => ((len + 1) / 2 - i) * DZ;
    const dh = (i) => ((d.nH + 1) / 2 - i) * DH;
    const ky = d.nH > 1 ? 1.25 : 1; // с двумя нейронами строки ячейки дальше друг от друга
    const last = (t) => d.outs.includes(t);
    const o1 = M.lin ? null : 's';
    const states = C.mem ? ['c', 'h'] : ['h'];
    let frames;
    let titles;
    let levels = [];
    // параметры: матрицы вентиля одной полосой U | W | b
    const mats = C.gates.map((g) => [['U' + g, d.nH, d.nI], ['W' + g, d.nH, d.nH], ['b' + g, d.nH, 0]]).concat([[['V', d.nO, d.nH], ['by', d.nO, 0]]]);
    const band = (row, x0, y0) => {
      let x = x0;
      row.forEach(([key, n1, cols]) => {
        const cc = Math.max(1, cols);
        J(n1).forEach((i) => J(cc).forEach((j) => push(cols ? key + '.' + i + '.' + j : key + '.' + i, [x + (j - 1) * (CW + 0.15), y0 - (i - 1) * VR, 0], null)));
        x += cc * (CW + 0.15) + 0.4;
      });
      return x - x0;
    };
    const wide = (row) => row.reduce((q, [, , cols]) => q + Math.max(1, cols) * (CW + 0.15) + 0.4, 0);

    if (!vert) {
      const PL = PLACE[kind];
      // ответ с тремя числами шире ячейки: раздвигаем моменты
      const dx = 2.1 * CX + CW + 2.6 + (d.nH - 1) * 1.6 + (d.all ? 2.4 + (d.nO - 1) * 2.4 : (d.nI - 1) * 0.6);
      const X = (t, c) => (t - 1) * dx + c * CX;
      const xDrop = d.nI > 1 ? (d.nI - 1) * 0.75 : 0;
      const oTop = -0.2 - Math.max(0, d.nO - 1) * 0.75;
      const row = 1.5 + d.nO * 1.35;
      states.forEach((r) => J(d.nH).forEach((i) => push(r + '.0.' + i, [X(0, PL[r][0]), PL[r][1] * ky, dh(i)], 0)));
      J(d.T).forEach((t) => {
        J(d.nI).forEach((i) => push('x.' + t + '.' + i, [X(t, 0.5), 0.2 - xDrop, depth(i, d.nI) * 0.95], t));
        Object.entries(PL).forEach(([r, [c, y]]) => J(d.nH).forEach((i) => push(r + '.' + t + '.' + i, [X(t, c), y * ky, dh(i)], t)));
        if (!last(t)) return;
        const y1 = o1 ? oTop - row : oTop;
        J(d.nO).forEach((i) => {
          if (o1) push(o1 + '.' + t + '.' + i, [X(t, 2.1), oTop, depth(i, d.nO)], t);
          push('yh.' + t + '.' + i, [X(t, 2.1), y1, depth(i, d.nO)], t);
          push('y.' + t + '.' + i, [X(t, 2.1) - 2.7 - (d.nO - 1) * 2.4, y1, depth(i, d.nO)], t);
        });
        push(d.all ? 'Lt.' + t : 'L', [X(t, 2.1), y1 - row, 0], t);
      });
      if (d.all) push('L', [X((d.T + 1) / 2, 2.1), (o1 ? oTop - row : oTop) - 2 * row, 0], null);
      // щит параметров слева, полосы сверху вниз
      const w = Math.max(...mats.map(wide));
      const step = mats.reduce((q, m) => q + m[0][1] * VR + 0.7, 0);
      let y = 6.5 * ky + step / 2;
      const x0 = X(0, 2.1) - CW - 2.6 - w - (d.nH - 1) * 1.6;
      mats.forEach((m) => {
        band(m, x0, y);
        y -= m[0][1] * VR + 0.7;
      });
      const zs = ((d.nH - 1) / 2) * DH + 1.4;
      frames = J(d.T).map((t) => ({ t, min: [X(t, 0) - 1.7, 2.6 * ky, -zs], max: [X(t, 2.1) + 1.7, 17.6 * ky, zs] }));
      titles = J(d.T).map((t) => ({ t, pos: [X(t, 0.9), 18.6 * ky + (d.nH - 1) * 0.6, 0] }));
      levels = [['x', 0.2], ['a', 3.9], ['g', 6.8], ['a2', 10], ['g2', 12.9], ['top', 16.1]].map(([key, h]) => ({ key, pos: [X(d.T, 2.1) + 2.2 + (d.nH - 1) * 1.6, key === 'x' ? h : h * ky, 0] }));
    } else {
      const PL = VPLACE[kind];
      const X = (c) => c * (CW + 0.5);
      let y = 0;
      const put = (r, t, len, c, y0) => J(len).forEach((i) => push(r + '.' + t + '.' + i, [X(c), y0 - (i - 1) * VR, 0], t));
      // щит параметров сверху: полосы переносятся по ширине модели
      let x = X(0);
      let hRow = 0;
      mats.forEach((m) => {
        const w = wide(m);
        if (x > X(0) && x + w > X(PL.cols) + 2.2) {
          x = X(0);
          y -= hRow + 0.4;
          hRow = 0;
        }
        band(m, x, y);
        x += w + 0.5;
        hRow = Math.max(hRow, m[0][1] * VR);
      });
      y -= hRow + 1;
      states.forEach((r) => {
        put(r, 0, d.nH, PL[r][0], y);
        y -= d.nH * VR;
      });
      frames = [];
      titles = [];
      J(d.T).forEach((t) => {
        titles.push({ t, pos: [X(0.6), y + 0.1, 0] });
        y -= 1.5;
        const top = y;
        put('x', t, d.nI, 0, y);
        Object.entries(PL).forEach(([r, q]) => { if (r !== 'cols') put(r, t, d.nH, q[0], top - q[1] * (d.nH * VR + 0.3)); });
        y -= Math.max(d.nI * VR, 2 * d.nH * VR + 0.3);
        frames.push({ t, min: [X(1) - 1.3, y + 0.75, -0.6], max: [X(PL.cols) + 1.3, top + 1.15, 0.6] });
        if (!last(t)) return;
        y -= 0.9;
        if (o1) put(o1, t, d.nO, 4, y);
        put('yh', t, d.nO, o1 ? 3 : 4, y);
        put('y', t, d.nO, o1 ? 2 : 3, y);
        push(d.all ? 'Lt.' + t : 'L', [X(1), y, 0], t);
        y -= d.nO * VR + 0.3;
      });
      if (d.all) push('L', [X(1), y - 0.4, 0], null);
    }
    const edges = [];
    M.nodes.forEach((x) => {
      if (!x.in) return;
      const wOf = new Map((x.pairs || []).map(([w, a]) => [a, w]));
      x.in.forEach((a) => edges.push({ a, b: x.id, w: wOf.get(a) || null, param: M.BY[a].kind === 'param' }));
    });
    return { M, cells, POS, edges, frames, titles, levels, vert };
  }
  /** Слагаемые числа: вес · вход, у смеси — доля · содержимое (доля GRU бывает 1 − z); производная — вклады стрелок. */
  function terms(M, id, grad) {
    const x = M.BY[id];
    if (grad || !x.prs) return D3.terms(M, id, grad);
    return x.prs.map(([a, b, inv]) => {
      const va = inv ? 1 - M.g[a] : M.g[a];
      return { ids: [a, b], tex: (inv ? '(1 - ' + M.BY[a].tex + ')' : M.BY[a].tex) + '\\cdot ' + M.BY[b].tex, va, vb: M.g[b], v: va * M.g[b], key: M.BY[a].fw };
    });
  }
  function passStages(p, n, phase, lang) {
    const lg = L3(lang);
    const X = ST[lg];
    const kind = p.kind;
    const C = CELL[kind];
    const M = MC.gatedQ.modelOf(p, phase === 're' ? n + 1 : n);
    const d = M.dm;
    const at = (rs, t, k = d.nH) => [].concat(...rs.map((r) => J(k).map((i) => r + '.' + t + '.' + i)));
    const out = [];
    const add = (key, time, list, dur, arg) => {
      const f = typeof X[key] === 'function' ? X[key] : X[key][kind];
      const [label, detail] = f(time, arg);
      out.push({ key: key + time, label, detail, dur: dur || 1.6, ids: list.filter((q) => M.BY[q]), time });
    };
    const io = (t) => at(['s', 'yh'], t, d.nO);
    if (phase === 'bw') {
      for (let t = d.T; t >= 1; t--) {
        if (d.outs.includes(t)) add('bo', t, io(t));
        add('bh', t, at(C.mem ? ['h', 'c'] : ['h'], t));
        add('be', t, at(C.gates.map((g) => 'a' + g).concat(C.sig, 'k', C.mem ? [] : ['m']), t));
      }
      add('p', 0, M.nodes.filter((x) => x.kind === 'param').map((x) => x.id), 2);
      return out;
    }
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const names = cap(C.sig.map((g) => GATE[kind][lg][g][0]).join(', '));
    J(d.T).forEach((t) => {
      add('x', t, at(['x'], t, d.nI));
      add('g', t, at([].concat(...C.sig.map((g) => ['a' + g, g])), t), 1.8, names);
      add('k', t, at((C.mem ? [] : ['m']).concat(['a' + C.cand, 'k']), t));
      if (C.mem) add('c', t, at(['c'], t));
      add('h', t, at(['h'], t));
      if (d.outs.includes(t)) add('o', t, io(t));
    });
    add('L', 0, d.outs.map((t) => 'Lt.' + t).concat(['L']), 2);
    return out;
  }

  MC.gated.KINDS.forEach((kind) => { D3.ADAPT[kind] = { scene, terms, passStages, txt: (lang) => TXT[kind][L3(lang)], own: (d) => d.nPar + (d.T - 1) * d.nCell + (d.outs.length - 1) * d.nO * (d.nH + 1) }; });
  MC.gated3D = { scene, terms, passStages, TXT, ST };
})(typeof window !== 'undefined' ? window : globalThis);
