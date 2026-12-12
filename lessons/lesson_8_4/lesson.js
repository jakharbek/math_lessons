/* Урок 8.4. Проверка градиента и устойчивость: рисунки.
   gc-h — погрешность разностной производной в зависимости от шага h (настоящая арифметика double);
   gc-bugs — проверка градиента сети 3–4–4–3 с подложенными ошибками обратного прохода;
   depth-grad — норма ошибки слоя ‖δˡ‖ по глубине сети: затухание и взрыв, инициализация. */
(function (root) {
  'use strict';
  const MC = root.MC;
  if (!MC || !MC.backprop) return;
  const M = MC.backprop.mlp;
  // f(x) = eˣ sin x в точке x = 1; производные — для оценки погрешности.
  const F = { f: (x) => Math.exp(x) * Math.sin(x), d: (x) => Math.exp(x) * (Math.sin(x) + Math.cos(x)), d2: (x) => 2 * Math.exp(x) * Math.cos(x), d3: (x) => 2 * Math.exp(x) * (Math.cos(x) - Math.sin(x)), x: 1 };
  const EPS = 2 ** -52;
  function diffErrors(lh) {
    const h = 10 ** lh;
    const x = F.x;
    const D = F.d(x);
    const fw = (F.f(x + h) - F.f(x)) / h;
    const cn = (F.f(x + h) - F.f(x - h)) / (2 * h);
    return [Math.abs(fw - D), Math.abs(cn - D)];
  }
  const SIZES = [3, 4, 4, 3];
  const BUGS = ['none', 'noY', 'noPhi', 'phiOfA', 'sign'];
  const sub = (n) => String(n).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  /** Наибольшая относительная ошибка по группам W¹, b¹, …; данные для рисунка и теста. */
  function checkGroups(seed, bug) {
    const net = M.randomNet(SIZES, 'tanh', 'softmax', seed, 1.3);
    const r = MC.backprop.rng(seed * 31 + 7);
    const x = [0, 0, 0].map(() => MC.backprop.gauss(r));
    const c = Math.floor(r() * 3);
    const y = [0, 1, 2].map((i) => (i === c ? 1 : 0));
    const fw = M.forward(net, x);
    const bw = M.backward(net, fw, y, bug === 'none' ? undefined : bug);
    const groups = [];
    for (let l = 0; l < SIZES.length - 1; l++) for (const g of ['W', 'b']) groups.push({ key: g + (l + 1), name: g + sub(l + 1), l: l + 1, err: 0 });
    for (const q of M.params(net)) {
      const e = M.relErr(M.gradOf(bw, q), M.numGrad(net, x, y, q));
      const grp = groups.find((gg) => gg.key === q.g + (q.l + 1));
      grp.err = Math.max(grp.err, e);
    }
    return groups;
  }
  MC.gradCheck = { diffErrors, checkGroups, F };
  if (!MC.widget || !root.document || !MC.bpui) return;
  const B = MC.bpui;
  const U = MC.util;
  const H = MC.h;
  const S = MC.svg;
  const fmt = (v, d = 3) => U.fmt(v, d);
  const SUP = (n) => String(n).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const pow10 = (k) => '10' + SUP(k);
  /** 3,2·10⁻⁸ — число в научной записи по правилам языка. */
  const sci = (v, d = 1) => {
    if (!isFinite(v)) return '∞';
    if (v === 0) return '0';
    const k = Math.floor(Math.log10(Math.abs(v)));
    if (k >= -2 && k <= 3) return fmt(v, Math.max(0, d + 1 - k));
    const m = v / 10 ** k;
    const ms = U.fmt(m, d);
    if (ms === '1' || ms === '1,0' || ms === '1.0') return pow10(k);
    if (ms === '10' || ms === '10,0' || ms === '10.0') return pow10(k + 1);
    return ms + '·' + pow10(k);
  };

  const T = MC.i18n.pick({
    ru: {
      h: {
        kicker: 'Рисунок 1', title: 'Погрешность разностной производной', aria: 'Погрешность разностной производной в зависимости от шага h, обе оси логарифмические',
        h: 'Шаг $h$', fwd: 'разность вперёд', cen: 'центральная', theory: 'оценка $Ch^p + \\varepsilon/h$', show: 'Показать оценку',
        xl: 'шаг h', yl: 'погрешность', ef: 'погрешность вперёд', ec: 'погрешность центральной', best: (a, b) => 'Лучший шаг: вперёд ' + a + ', центральная ' + b,
        note: (h, a, b) => 'h = ' + h + ': разность вперёд ошибается на ' + a + ', центральная — на ' + b + '. Справа от минимума правит ошибка формулы, слева — округление.',
      },
      b: {
        kicker: 'Рисунок 2', title: 'Проверка градиента сети 3–4–4–3', aria: 'Наибольшая относительная ошибка градиента по группам параметров, шкала логарифмическая',
        bug: 'Обратный проход', bugs: { none: 'верный', noY: 'забыто −y', noPhi: 'без φ′', phiOfA: 'φ′(a) вместо φ′(z)', sign: 'знак в δ' },
        other: 'Другая сеть', xl: 'отн. ошибка', ok: 'верно', bad: 'ошибка',
        rmax: 'наибольшая ошибка', rbad: 'расходятся', none: 'нет',
        noteOk: (e) => 'Все группы согласованы: наибольшая относительная ошибка ' + e + ' — это шум округления центральной разности.',
        noteOut: (g) => 'Расходятся все группы, включая выходной слой (' + g + '): ошибка уже в δ выхода.',
        noteMid: (g, l) => 'Расходятся ' + g + ', а слои выше ' + l + ' верны: ошибка там, где δ передаётся назад из слоя ' + (l + 1) + ' в слой ' + l + '.',
      },
      d: {
        kicker: 'Рисунок 3', title: 'Ошибка слоя по глубине сети', aria: 'Норма ошибки слоя по номеру слоя, шкала логарифмическая',
        act: 'Активация', init: 'Начальные веса', inits: { small: '0,5/√n', xavier: 'Ксавье 1/√n', he: 'Хе √2/√n', big: '2/√n' }, depth: 'Глубина',
        xl: 'слой l', yl: '‖δˡ‖', ratio: '‖δ¹‖ / ‖δᴰ‖', spread: 'разброс aᴰ', verdict: 'итог',
        v: { vanish: 'затухает', explode: 'взрывается', ok: 'держится' },
        note: (r, v) => 'Ошибка первого слоя в ' + r + ' от ошибки последнего: градиент ' + v + '. Ширина слоёв 32, среднее по 8 входам.',
      },
    },
    en: {
      h: {
        kicker: 'Figure 1', title: 'The error of a difference quotient', aria: 'Error of the difference quotient as a function of the step h, both axes logarithmic',
        h: 'Step $h$', fwd: 'forward difference', cen: 'central', theory: 'estimate $Ch^p + \\varepsilon/h$', show: 'Show the estimate',
        xl: 'step h', yl: 'error', ef: 'forward error', ec: 'central error', best: (a, b) => 'Best step: forward ' + a + ', central ' + b,
        note: (h, a, b) => 'h = ' + h + ': the forward difference is off by ' + a + ', the central one by ' + b + '. Right of the minimum the formula error rules, left of it rounding does.',
      },
      b: {
        kicker: 'Figure 2', title: 'Gradient check of a 3–4–4–3 network', aria: 'Largest relative error of the gradient per parameter group, logarithmic scale',
        bug: 'Backward pass', bugs: { none: 'correct', noY: 'forgot −y', noPhi: 'no φ′', phiOfA: 'φ′(a) instead of φ′(z)', sign: 'sign in δ' },
        other: 'Another network', xl: 'rel. error', ok: 'correct', bad: 'bug',
        rmax: 'largest error', rbad: 'disagree', none: 'none',
        noteOk: (e) => 'All groups agree: the largest relative error is ' + e + ', which is the rounding noise of the central difference.',
        noteOut: (g) => 'All groups disagree, the output layer included (' + g + '): the bug is already in the output δ.',
        noteMid: (g, l) => 'The groups ' + g + ' disagree, while the layers above ' + l + ' are correct: the bug is where δ is passed back from layer ' + (l + 1) + ' to layer ' + l + '.',
      },
      d: {
        kicker: 'Figure 3', title: 'Layer error across the depth of a network', aria: 'Norm of the layer error by layer number, logarithmic scale',
        act: 'Activation', init: 'Initial weights', inits: { small: '0.5/√n', xavier: 'Xavier 1/√n', he: 'He √2/√n', big: '2/√n' }, depth: 'Depth',
        xl: 'layer l', yl: '‖δˡ‖', ratio: '‖δ¹‖ / ‖δᴰ‖', spread: 'spread of aᴰ', verdict: 'verdict',
        v: { vanish: 'vanishes', explode: 'explodes', ok: 'holds' },
        note: (r, v) => 'The error of the first layer is ' + r + ' times that of the last one: the gradient ' + v + '. Layers are 32 wide, averaged over 8 inputs.',
      },
    },
    uz: {
      h: {
        kicker: '1-rasm', title: 'Ayirmali hosilaning xatosi', aria: 'Ayirmali hosila xatosining h qadamga bog‘liqligi, ikkala o‘q logarifmik',
        h: '$h$ qadam', fwd: 'oldinga ayirma', cen: 'markaziy', theory: '$Ch^p + \\varepsilon/h$ baho', show: 'Bahoni ko‘rsatish',
        xl: 'h qadam', yl: 'xato', ef: 'oldinga xato', ec: 'markaziy xato', best: (a, b) => 'Eng yaxshi qadam: oldinga ' + a + ', markaziy ' + b,
        note: (h, a, b) => 'h = ' + h + ': oldinga ayirma ' + a + ' ga, markaziy ' + b + ' ga adashadi. Minimumdan o‘ngda formula xatosi, chapda yaxlitlash ustun.',
      },
      b: {
        kicker: '2-rasm', title: '3–4–4–3 tarmoq gradiyentini tekshirish', aria: 'Parametr guruhlari bo‘yicha gradiyentning eng katta nisbiy xatosi, logarifmik shkala',
        bug: 'Teskari o‘tish', bugs: { none: 'to‘g‘ri', noY: '−y unutilgan', noPhi: 'φ′ siz', phiOfA: 'φ′(z) o‘rniga φ′(a)', sign: 'δ da ishora' },
        other: 'Boshqa tarmoq', xl: 'nisbiy xato', ok: 'to‘g‘ri', bad: 'xato',
        rmax: 'eng katta xato', rbad: 'mos kelmaydi', none: 'yo‘q',
        noteOk: (e) => 'Barcha guruhlar mos: eng katta nisbiy xato ' + e + ' — bu markaziy ayirmaning yaxlitlash shovqini.',
        noteOut: (g) => 'Barcha guruhlar, chiqish qatlami ham (' + g + ') mos kelmaydi: xato chiqishdagi δ ning o‘zida.',
        noteMid: (g, l) => g + ' mos kelmaydi, ' + l + ' dan yuqori qatlamlar esa to‘g‘ri: xato δ ' + (l + 1) + '-qatlamdan ' + l + '-qatlamga orqaga uzatiladigan joyda.',
      },
      d: {
        kicker: '3-rasm', title: 'Tarmoq chuqurligi bo‘yicha qatlam xatosi', aria: 'Qatlam xatosi normasining qatlam raqamiga bog‘liqligi, logarifmik shkala',
        act: 'Faollashtirish', init: 'Boshlang‘ich vaznlar', inits: { small: '0,5/√n', xavier: 'Ksavye 1/√n', he: 'Xe √2/√n', big: '2/√n' }, depth: 'Chuqurlik',
        xl: 'l qatlam', yl: '‖δˡ‖', ratio: '‖δ¹‖ / ‖δᴰ‖', spread: 'aᴰ tarqoqligi', verdict: 'xulosa',
        v: { vanish: 'so‘nadi', explode: 'portlaydi', ok: 'saqlanadi' },
        note: (r, v) => 'Birinchi qatlam xatosi oxirgisinikidan ' + r + ' marta: gradiyent ' + v + '. Qatlamlar kengligi 32, 8 ta kirish bo‘yicha o‘rtacha.',
      },
    },
  });

  /** Подписи делений «10ᵏ» вдоль оси (Plot.axes рисует только числа). */
  function logTicks(p, xs, ys, small) {
    const [x0] = p.px;
    const [y0] = p.py;
    const cls = 'tick-label' + (small ? ' small' : '');
    for (const v of xs || []) p.back.appendChild(S('text', { class: cls, x: p.sx(v).toFixed(1), y: y0 + 18, 'text-anchor': 'middle' }, pow10(v)));
    for (const v of ys || []) p.back.appendChild(S('text', { class: cls, x: x0 - 6, y: (p.sy(v) + 4).toFixed(1), 'text-anchor': 'end' }, pow10(v)));
  }
  const range = (a, b, s) => {
    const out = [];
    for (let v = a; v <= b + 1e-9; v += s) out.push(Math.round(v));
    return out;
  };

  /* ==================== рисунок 1: погрешность разностной производной (gc-h) ==================== */
  MC.widget('gc-h', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.h.kicker, title: T.h.title });
    const Wd = B.widthOf(fig.plot);
    const small = Wd < 520;
    const p = new MC.Plot(fig.plot, { width: Wd, height: small ? 320 : 380, x: [-15.5, -0.5], y: [-13.5, -0.2], margin: { l: 46, b: 34, r: 14, t: 14 }, label: T.h.aria });
    let lh = -5;
    let theory = true;
    const sl = MC.fig.slider({ label: T.h.h, min: -15, max: -1, step: 0.25, value: lh, fmt: (v) => sci(10 ** v), oninput: (v) => { lh = v; draw(); } });
    const ck = MC.fig.check(T.h.show, theory, (v) => { theory = v; draw(); });
    fig.controls.append(sl.el, ck.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'f', label: T.h.ef }, { key: 'c', label: T.h.ec }]);
    // кривые: настоящая арифметика double
    const ks = [];
    for (let k = -15.5; k <= -0.5 + 1e-9; k += 0.05) ks.push(k);
    const errs = ks.map((k) => diffErrors(k));
    const lg = (e) => Math.log10(Math.max(e, 1e-16));
    const curF = ks.map((k, i) => [k, lg(errs[i][0])]);
    const curC = ks.map((k, i) => [k, lg(errs[i][1])]);
    const best = (j) => ks[errs.reduce((bi, e, i) => (e[j] < errs[bi][j] ? i : bi), 0)];
    const bF = best(0);
    const bC = best(1);
    const fx = Math.abs(F.f(F.x));
    const thF = ks.map((k) => [k, lg((Math.abs(F.d2(F.x)) * 10 ** k) / 2 + (2 * EPS * fx) / 10 ** k)]);
    const thC = ks.map((k) => [k, lg((Math.abs(F.d3(F.x)) * 10 ** (2 * k)) / 6 + (EPS * fx) / 10 ** k)]);
    function draw() {
      p.axes({ labels: false, xTicks: range(-15, -1, 2), yTicks: range(-12, -2, 2) });
      logTicks(p, range(-15, -1, small ? 4 : 2), range(-12, -2, 2), small);
      p.back.appendChild(S('text', { class: 'lbl', x: p.px[1] - 4, y: p.py[0] - 8, 'text-anchor': 'end' }, T.h.xl));
      p.clear();
      if (theory) {
        p.path(thF, 'curve warm dash thin');
        p.path(thC, 'curve accent dash thin');
      }
      p.path(curF, 'curve warm');
      p.path(curC, 'curve accent');
      p.seg(lh, -13.5, lh, -0.2, 'guide');
      const [ef, ec] = diffErrors(lh);
      p.dot(lh, lg(ef), 'warm');
      p.dot(lh, lg(ec), 'accent');
      // легенда
      const lx = -15;
      const lw = small ? 1.1 : 0.7;
      p.seg(lx, -11.4, lx + lw, -11.4, 'curve warm', 'front');
      p.text(lx + lw + 0.2, -11.4, T.h.fwd, 'tick-label', { dy: 4 });
      p.seg(lx, -12.6, lx + lw, -12.6, 'curve accent', 'front');
      p.text(lx + lw + 0.2, -12.6, T.h.cen, 'tick-label', { dy: 4 });
      ro.set('f', sci(ef), 'warm');
      ro.set('c', sci(ec));
      B.setNote(fig, T.h.note(sci(10 ** lh), sci(ef), sci(ec)) + ' ' + T.h.best(pow10(Math.round(bF)), pow10(Math.round(bC))) + '.');
    }
    draw();
  });

  /* ==================== рисунок 2: проверка градиента с подложенными ошибками (gc-bugs) ==================== */
  MC.widget('gc-bugs', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.b.kicker, title: T.b.title });
    let bug = 'none';
    let seed = 3;
    const Wd = B.widthOf(fig.plot);
    const small = Wd < 520;
    const p = new MC.Plot(fig.plot, { width: Wd, height: 300, x: [-12.5, 0.6], y: [0, 6], margin: { l: 44, r: 14, t: 18, b: 34 }, label: T.b.aria });
    const bugSeg = MC.fig.seg(BUGS.map((b) => ({ value: b, label: T.b.bugs[b] })), bug, (b) => { bug = b; draw(); }, T.b.bug);
    const bOther = MC.fig.button('reset', T.b.other, () => { seed++; draw(); });
    fig.controls.append(bugSeg.el, H('div', { class: 'row' }, bOther));
    const ro = MC.fig.readout(fig.readout, [{ key: 'm', label: T.b.rmax }, { key: 'b', label: T.b.rbad }]);
    function draw() {
      const groups = checkGroups(seed, bug);
      p.axes({ labels: false, xTicks: range(-12, 0, 2), yTicks: [] });
      logTicks(p, range(-12, 0, small ? 4 : 2), [], small);
      p.clear();
      // полосы: «верно» (меньше 10⁻⁷) и «ошибка» (больше 10⁻²)
      p.polygon([[-12.5, 0], [-7, 0], [-7, 6], [-12.5, 6]], 'band');
      p.polygon([[-2, 0], [0.6, 0], [0.6, 6], [-2, 6]], 'band bad');
      p.text(-12.3, 5.75, T.b.ok, 'tick-label', { dy: 4 });
      p.text(0.4, 5.75, T.b.bad, 'tick-label', { dy: 4, anchor: 'end' });
      const bad = [];
      groups.forEach((g, i) => {
        const yc = 5.1 - i * 0.92;
        const v = Math.log10(Math.max(g.err, 1e-13));
        const isBad = g.err > 1e-4;
        if (isBad) bad.push(g);
        const x0 = p.sx(-12.5);
        const x1 = p.sx(Math.min(v, 0.5));
        p.main.appendChild(S('rect', { class: 'barr' + (isBad ? ' bad' : ' ok'), x: x0.toFixed(1), y: (p.sy(yc + 0.3)).toFixed(1), width: Math.max(1, x1 - x0).toFixed(1), height: (p.sy(yc - 0.3) - p.sy(yc + 0.3)).toFixed(1) }));
        p.back.appendChild(S('text', { class: 'tick-label', x: p.px[0] - 6, y: (p.sy(yc) + 4).toFixed(1), 'text-anchor': 'end' }, g.name));
        p.text(Math.min(v, 0.5), yc, sci(g.err), 'tick-label', { dx: v > -3 ? -6 : 6, dy: 4, anchor: v > -3 ? 'end' : 'start' });
      });
      const mx = Math.max(...groups.map((g) => g.err));
      ro.set('m', sci(mx), bad.length ? 'warm' : '');
      ro.set('b', bad.length ? bad.map((g) => g.name).join(' ') : T.b.none);
      if (!bad.length) B.setNote(fig, T.b.noteOk(sci(mx)));
      else {
        const top = Math.max(...bad.map((g) => g.l));
        const K = SIZES.length - 1;
        const names = bad.map((g) => g.name).join(', ');
        if (top === K) B.setNote(fig, T.b.noteOut(names), 'warn');
        else B.setNote(fig, T.b.noteMid(names, top), 'warn');
      }
    }
    draw();
  });

  /* ==================== рисунок 3: ошибка слоя по глубине (depth-grad) ==================== */
  const INITS = { small: 0.5, xavier: 1, he: Math.SQRT2, big: 2 };
  MC.widget('depth-grad', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.d.kicker, title: T.d.title });
    let act = 'tanh';
    let init = 'xavier';
    let depth = 16;
    const Wd = B.widthOf(fig.plot);
    const small = Wd < 520;
    const p = new MC.Plot(fig.plot, { width: Wd, height: small ? 300 : 340, x: [0.3, depth + 0.7], y: [-6, 1], margin: { l: 46, r: 14, t: 16, b: 34 }, label: T.d.aria });
    const actSeg = MC.fig.seg([{ value: 'tanh', label: 'tanh' }, { value: 'relu', label: 'ReLU' }, { value: 'sigmoid', label: 'σ' }], act, (a) => { act = a; draw(); }, T.d.act);
    const initSeg = MC.fig.seg(Object.keys(INITS).map((k) => ({ value: k, label: T.d.inits[k] })), init, (k) => { init = k; draw(); }, T.d.init);
    const dS = MC.fig.slider({ label: T.d.depth, min: 4, max: 30, step: 1, value: depth, fmt: (v) => String(v), oninput: (v) => { depth = v; draw(); } });
    fig.controls.append(actSeg.el, initSeg.el, dS.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'r', label: T.d.ratio }, { key: 's', label: T.d.spread }, { key: 'v', label: T.d.verdict }]);
    function draw() {
      const prof = M.depthProfile({ depth, width: 32, act, scale: INITS[init], seed: 7, samples: 8 });
      const lg = prof.grad.map((v) => Math.log10(Math.max(v, 1e-30)));
      const lo = Math.min(-2, Math.floor(Math.min(...lg)) - 1);
      const hi = Math.max(1, Math.ceil(Math.max(...lg)) + 1);
      p.setDomain([0.3, depth + 0.7], [lo, hi]);
      const span = hi - lo;
      const st = span > 16 ? 4 : span > 8 ? 2 : 1;
      const yt = range(Math.ceil(lo / st) * st, hi, st);
      const xs = range(1, depth, depth > 16 ? 4 : depth > 8 ? 2 : 1);
      p.axes({ labels: false, xTicks: [], yTicks: yt });
      logTicks(p, null, yt, small);
      for (const v of xs) p.back.appendChild(S('text', { class: 'tick-label' + (small ? ' small' : ''), x: p.sx(v).toFixed(1), y: p.py[0] + 18, 'text-anchor': 'middle' }, String(v)));
      p.back.appendChild(S('text', { class: 'lbl', x: p.px[0] + 8, y: p.py[1] + 14 }, T.d.yl));
      p.clear();
      const bw = Math.max(2, ((p.px[1] - p.px[0]) / (depth + 0.4)) * 0.7);
      lg.forEach((v, i) => {
        const x = p.sx(i + 1);
        const y0 = p.sy(lo);
        const y1 = p.sy(v);
        p.main.appendChild(S('rect', { class: 'barr', x: (x - bw / 2).toFixed(1), y: Math.min(y0, y1).toFixed(1), width: bw.toFixed(1), height: Math.max(1, Math.abs(y0 - y1)).toFixed(1) }));
      });
      // уровень последнего слоя — ориентир
      p.seg(0.3, lg[depth - 1], depth + 0.7, lg[depth - 1], 'guide');
      const ratio = prof.grad[0] / prof.grad[depth - 1];
      const v = ratio < 0.05 ? 'vanish' : ratio > 20 ? 'explode' : 'ok';
      ro.set('r', sci(ratio), v === 'ok' ? '' : 'warm');
      ro.set('s', sci(prof.spread[depth - 1], 1));
      ro.set('v', T.d.v[v]);
      B.setNote(fig, T.d.note(sci(ratio), T.d.v[v]), v === 'ok' ? '' : 'warn');
    }
    draw();
  });

})(typeof window !== 'undefined' ? window : globalThis);
