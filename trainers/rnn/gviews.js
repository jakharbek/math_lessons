/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: рисунок LSTM и GRU (MC.gatedViews). Числа — из графа величин (MC.gatedQ), нерешённое — «?».
 *
 *   netSvg(p, n, phase, o) — шаг обучения n из трёх частей:
 *     states — лента состояний: столбец на момент времени (вход, память, состояние, ответ, потери); щелчок по заголовку
 *       столбца открывает этот момент в схеме;
 *     cell   — ячейка изнутри в один момент: дорога памяти поверху, вентили-краны (заливка клетки — насколько открыт),
 *       узлы × и +, провода от прошлого состояния и входа; в обратном проходе те же провода со стрелками назад;
 *     params — параметры по вентилям (в фазе up — до и после шага).
 *     В карточке задачи видны все три; у шага листа или разбора (o.hl = {stage, time, gate}) — только нужные.
 *   schemeOf(M, W) — раскладка ячейки (чистая): {W, H, vecs: [{r, t, x, y, h, ids}], ops, wires}.
 *   Каркас карточки, проход по времени и разбор клетки — общие с простой ячейкой: views.js (MC.rnnViews).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const H = (...a) => MC.h(...a);
  const S = (...a) => MC.svg(...a);
  const { CELL, GATE, vecOf, parOf, L3, tr3 } = MC.gated;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

  const TXT = tr3({
    title: [{ lstm: 'LSTM: лента состояний и ячейка изнутри', gru: 'GRU: лента состояний и ячейка изнутри' }, { lstm: 'LSTM: the tape of states and the cell inside', gru: 'GRU: the tape of states and the cell inside' }, { lstm: 'LSTM: holatlar tasmasi va yacheyka ichidan', gru: 'GRU: holatlar tasmasi va yacheyka ichidan' }],
    states: ['Лента состояний', 'Tape of states', 'Holatlar tasmasi'],
    inside: [(t) => 'Ячейка изнутри, момент ' + t, (t) => 'The cell inside, time ' + t, (t) => 'Yacheyka ichidan, ' + t + '-vaqt'],
    pick: [(t) => 'Показать ячейку в момент ' + t, (t) => 'Show the cell at time ' + t, (t) => t + '-vaqtdagi yacheykani ko‘rsatish'],
    start: ['начало', 'start', 'boshi'],
    row: [{ x: 'вход', c: 'память', h: 'состояние', s: 'до активации', yh: 'ответ', y: 'верно', L: 'потери', d: 'ошибка', len: 'доходит назад' }, { x: 'input', c: 'memory', h: 'state', s: 'before activation', yh: 'answer', y: 'correct', L: 'loss', d: 'error', len: 'reaches back' }, { x: 'kirish', c: 'xotira', h: 'holat', s: 'aktivatsiyagacha', yh: 'javob', y: 'to‘g‘risi', L: 'yo‘qotish', d: 'xato', len: 'orqaga yetadi' }],
    len: [(v) => 'длина градиента: ' + v, (v) => 'length of the gradient: ' + v, (v) => 'gradiyent uzunligi: ' + v],
    out: ['Выход', 'Output', 'Chiqish'],
    hint: [
      {
        fw: { lstm: 'Поверху — дорога памяти: $c_{t-1}$ умножается на вентиль забывания $f_t$, к ней прибавляется $i_t\\tilde c_t$. Заливка клетки вентиля показывает, насколько он открыт. Щёлкните по номеру момента в ленте, чтобы увидеть ячейку в этот момент.', gru: 'Поверху — дорога состояния: $h_{t-1}$ умножается на $1 - z_t$, к нему прибавляется $z_t\\tilde h_t$. Заливка клетки вентиля показывает, насколько он открыт. Щёлкните по номеру момента в ленте, чтобы увидеть ячейку в этот момент.' },
        bw: { lstm: 'Те же провода, но стрелки назад: в каждой клетке — производная потерь по ней. По дороге памяти градиент умножается только на $f_t$. Полоска под столбцом ленты — длина градиента памяти: видно, сколько его дошло до ранних моментов.', gru: 'Те же провода, но стрелки назад: в каждой клетке — производная потерь по ней. По прямой дороге градиент умножается только на $1 - z_t$. Полоска под столбцом ленты — длина градиента состояния: видно, сколько его дошло до ранних моментов.' },
        up: 'Новые параметры: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. У каждого вентиля и у кандидата свои веса, и они одни на все моменты времени.',
        re: 'Та же последовательность, новые параметры: прямой проход заново. Сравните вентили и потери с прежними.',
      },
      {
        fw: { lstm: 'Along the top runs the memory road: $c_{t-1}$ is multiplied by the forget gate $f_t$, and $i_t\\tilde c_t$ is added to it. The filling of a gate cell shows how far it is open. Click the number of a moment in the tape to see the cell at that moment.', gru: 'Along the top runs the road of the state: $h_{t-1}$ is multiplied by $1 - z_t$, and $z_t\\tilde h_t$ is added to it. The filling of a gate cell shows how far it is open. Click the number of a moment in the tape to see the cell at that moment.' },
        bw: { lstm: 'The same wires with the arrows back: every cell holds the derivative of the loss with respect to it. Along the memory road the gradient is multiplied only by $f_t$. The bar under a column of the tape is the length of the memory gradient: it shows how much of it reached the early moments.', gru: 'The same wires with the arrows back: every cell holds the derivative of the loss with respect to it. Along the direct road the gradient is multiplied only by $1 - z_t$. The bar under a column of the tape is the length of the state gradient: it shows how much of it reached the early moments.' },
        up: 'New parameters: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. Every gate and the candidate have their own weights, and they are the same for all time steps.',
        re: 'The same sequence, new parameters: a forward pass again. Compare the gates and the loss with the old ones.',
      },
      {
        fw: { lstm: 'Yuqoridan xotira yo‘li o‘tadi: $c_{t-1}$ unutish ventili $f_t$ ga ko‘paytiriladi va unga $i_t\\tilde c_t$ qo‘shiladi. Ventil katagining to‘ldirilishi u qancha ochiqligini ko‘rsatadi. Tasmada vaqt raqamini bosing — yacheykani shu vaqtda ko‘rasiz.', gru: 'Yuqoridan holat yo‘li o‘tadi: $h_{t-1}$ soni $1 - z_t$ ga ko‘paytiriladi va unga $z_t\\tilde h_t$ qo‘shiladi. Ventil katagining to‘ldirilishi u qancha ochiqligini ko‘rsatadi. Tasmada vaqt raqamini bosing — yacheykani shu vaqtda ko‘rasiz.' },
        bw: { lstm: 'O‘sha simlar, lekin strelkalar orqaga: har bir katakda — yo‘qotishning u bo‘yicha hosilasi. Xotira yo‘li bo‘ylab gradiyent faqat $f_t$ ga ko‘paytiriladi. Tasma ustuni ostidagi chiziq — xotira gradiyenti uzunligi: undan qanchasi dastlabki vaqtlarga yetgani ko‘rinadi.', gru: 'O‘sha simlar, lekin strelkalar orqaga: har bir katakda — yo‘qotishning u bo‘yicha hosilasi. To‘g‘ri yo‘l bo‘ylab gradiyent faqat $1 - z_t$ ga ko‘paytiriladi. Tasma ustuni ostidagi chiziq — holat gradiyenti uzunligi: undan qanchasi dastlabki vaqtlarga yetgani ko‘rinadi.' },
        up: 'Yangi parametrlar: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. Har bir ventil va nomzodning o‘z vaznlari bor va ular barcha vaqt qadamlari uchun bitta.',
        re: 'O‘sha ketma-ketlik, yangi parametrlar: to‘g‘ri o‘tish qaytadan. Ventillar va yo‘qotishni avvalgilari bilan solishtiring.',
      },
    ],
  });
  const TX = (lang) => TXT[L3(lang)];

  /* =================================================================================
   * Раскладка ячейки (без DOM)
   * ================================================================================= */
  const CW = 48; // клетка схемы
  const CH = 22;
  const GAP = 2;
  function schemeOf(M, t, W0) {
    const { dm: d, C } = M;
    const W = Math.round(Math.min(780, Math.max(334, W0)));
    const vh = d.nH * CH + (d.nH - 1) * GAP;
    const vecs = [];
    const ops = [];
    const wires = [];
    const put = (r, tt, x, y) => {
      const v = vecOf(M, r, tt);
      const q = { r, t: tt, x, y, h: vh, ids: v.ids, top: y - vh / 2, bot: y + vh / 2 };
      vecs.push(q);
      return q;
    };
    const op = (k, x, y, r = 9) => {
      const q = { k, x, y, r };
      ops.push(q);
      return q;
    };
    /** Провод по точкам; tip — стрелка в конце (в обратном проходе — в начале), kind: road | h | x. */
    const wire = (pts, tip = true, kind = '') => wires.push({ pts, tip, kind });
    const L = CW / 2 + 5;
    const R = W - L;
    const col = (k, of) => L + ((R - L) * k) / of;
    const yR = 24 + vh / 2;
    let hb;
    let xb;
    let H1;
    const sums = (q) => {
      wire([[q.x - 9, hb], [q.x - 9, q.bot + 3]], true, 'h');
      wire([[q.x + 9, xb], [q.x + 9, q.bot + 3]], true, 'x');
    };
    const act = (a, b, k) => {
      const o = op(k, a.x, (a.top + b.bot) / 2, 10);
      wire([[a.x, a.top - 1], [a.x, o.y + 11]], false);
      wire([[a.x, o.y - 11], [a.x, b.bot + 3]]);
      return o;
    };
    if (C.mem) {
      const [xf, xi, xk, xo] = [1, 2, 3, 4].map((k) => col(k, 5));
      const yT = yR + vh / 2 + 20;
      const yM = yR + vh / 2 + 56;
      const yG = yM + 34 + vh / 2;
      const yA = yG + vh + 44;
      hb = yA + vh / 2 + 18;
      xb = hb + 14;
      const c0 = put('c', t - 1, L, yR);
      const c1 = put('c', t, R, yR);
      const mf = op('×', xf, yR);
      const pl = op('+', xk, yR);
      const mi = op('×', xk, yM);
      const mo = op('×', R, yM);
      const th = op('tanh', R, yT, 13);
      const g = {};
      [['f', xf], ['i', xi], ['k', xk], ['o', xo]].forEach(([r, x]) => {
        g[r] = put(r === 'k' ? 'k' : 'g.' + r, t, x, yG);
        const a = put('a.' + (r === 'k' ? C.cand : r), t, x, yA);
        act(a, g[r], r === 'k' ? 'tanh' : 'σ');
        g[r].a = a;
      });
      const h1 = put('h', t, R, yG);
      const h0 = put('h', t - 1, L, yA);
      wire([[c0.x + CW / 2, yR], [mf.x - 11, yR]], true, 'road');
      wire([[mf.x + 10, yR], [pl.x - 11, yR]], true, 'road');
      wire([[pl.x + 10, yR], [c1.x - CW / 2 - 3, yR]], true, 'road');
      wire([[xf, g.f.top - 1], [xf, yR + 11]]);
      wire([[xi, g.i.top - 1], [xi, yM], [xk - 11, yM]]);
      wire([[xk, g.k.top - 1], [xk, yM + 11]]);
      wire([[xk, yM - 10], [xk, yR + 11]]);
      wire([[xo, g.o.top - 1], [xo, yM], [R - 11, yM]]);
      wire([[R, c1.bot + 1], [R, th.y - 13]], false);
      wire([[R, th.y + 13], [R, yM - 11]]);
      wire([[R, yM + 10], [R, h1.top - 3]]);
      wire([[L, h0.bot + 1], [L, hb], [xo - 9, hb]], false, 'h');
      ['f', 'i', 'k', 'o'].forEach((r) => sums(g[r].a));
      wire([[xf + 9, xb], [xo + 9, xb]], false, 'x');
    } else {
      const [xz, xk, xr] = [1, 2, 3].map((k) => col(k, 4));
      const yM = yR + vh / 2 + 36;
      const yK = yM + 32 + vh / 2;
      const yH = yK + vh + 44;
      const yG = yH + vh + 34;
      const yA = yG + vh + 44;
      hb = yA + vh / 2 + 18;
      xb = hb + 14;
      const h0 = put('h', t - 1, L, yR);
      const h1 = put('h', t, R, yR);
      const m1 = op('×', xz, yR);
      const pl = op('+', xk, yR);
      const mk = op('×', xk, yM);
      const k = put('k', t, xk, yK);
      const ah = put('a.' + C.cand, t, xk, yH);
      act(ah, k, 'tanh');
      const z = put('g.z', t, xz, yG);
      const m = put('m', t, xk, yG);
      const r = put('g.r', t, xr, yG);
      const az = put('a.z', t, xz, yA);
      const ar = put('a.r', t, xr, yA);
      act(az, z, 'σ');
      act(ar, r, 'σ');
      const mx = (xk + xr) / 2;
      const mr = op('×', mx, yG, 8);
      wire([[h0.x + CW / 2, yR], [m1.x - 11, yR]], true, 'road');
      wire([[m1.x + 10, yR], [pl.x - 11, yR]], true, 'road');
      wire([[pl.x + 10, yR], [h1.x - CW / 2 - 3, yR]], true, 'road');
      wire([[xz, z.top - 1], [xz, yR + 11]]);
      wire([[xz, yM], [xk - 11, yM]]);
      ops.push({ k: '1−', x: xz, y: (yR + yM) / 2 + 1, r: 10 });
      wire([[xk, k.top - 1], [xk, yM + 11]]);
      wire([[xk, yM - 10], [xk, yR + 11]]);
      wire([[r.x - CW / 2 - 1, yG], [mr.x + 9, yG]], false);
      wire([[mr.x - 8, yG], [m.x + CW / 2 + 2, yG]]);
      wire([[mx, hb], [mx, yG + 10]], true, 'h');
      wire([[xk, m.top - 1], [xk, ah.bot + 3]]);
      const qx = (xz + xk) / 2;
      wire([[qx, xb], [qx, yH], [xk - CW / 2 - 3, yH]], true, 'x');
      wire([[L, h0.bot + 1], [L, hb], [xr - 9, hb]], false, 'h');
      sums(az);
      sums(ar);
      wire([[xz + 9, xb], [xr + 9, xb]], false, 'x');
    }
    // вход — посередине под шиной
    const xv = vecOf(M, 'x', t);
    const yX = xb + 14 + CH / 2;
    const wide = xv.ids.length * (CW + GAP) - GAP;
    const mid = C.mem ? W / 2 : (col(2, 4) + col(3, 4)) / 2;
    vecs.push({ r: 'x', t, x: mid, y: yX, h: CH, ids: xv.ids, row: true, w: wide, top: yX - CH / 2, bot: yX + CH / 2 });
    wire([[mid, yX - CH / 2 - 1], [mid, xb]], false, 'x');
    H1 = yX + CH / 2 + 6;
    return { W, H: Math.round(H1), vecs, ops, wires };
  }

  let mid = 0;
  let parOpen = false;
  /* =================================================================================
   * Рисунок
   * ================================================================================= */
  function netSvg(p, n, phase, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = MC.rnnTrainer._pure;
    const V = MC.rnnViews;
    const X0 = V.TXT[lang] || V.TXT.ru;
    const known = o.known || (() => true);
    const grad = phase === 'bw';
    const M = MC.gatedQ.model(p, phase === 're' ? n + 1 : n);
    const { dm: d, N, C } = M;
    const sel = o.sel && M.BY[o.sel] ? o.sel : null;
    const rel = V.related(p, sel, n);
    const live = typeof o.onSelect === 'function';
    const hl = o.hl || null;
    const W = o.width || 720;
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : v && Math.abs(v) < 0.001 ? 5 : 3);
    const state = (Mx, id, g) => {
      const q = V.valueOf(Mx, id, g);
      const show = known(q.key);
      return { v: q.v, show, text: show ? fmt(q.v) : '?' };
    };
    const big = (Mx, ids, g) => Math.max(1e-9, ...ids.map((id) => Math.abs(V.valueOf(Mx, id, g).v)));
    const clsOf = (id, q) => (q.show ? (q.v > 0 ? ' pos' : q.v < 0 ? ' neg' : '') : ' unk') + (rel.has(id) ? ' rel' : '') + (id === sel ? ' sel' : '');
    const nameOf = (Mx, id) => Mx.BY[id].nm.b + (Mx.BY[id].nm.sup ? ' ' + Mx.BY[id].nm.sup : '') + (Mx.BY[id].nm.sub ? ' ' + Mx.BY[id].nm.sub : '');
    const bind = (e, Mx, id, q) => {
      if (!live) return e;
      const at = { tabindex: '0', role: 'button', 'aria-pressed': String(id === sel), 'aria-label': (grad ? '∂L/∂' : '') + nameOf(Mx, id) + ' = ' + q.text };
      Object.keys(at).forEach((k) => e.setAttribute(k, at[k]));
      e.addEventListener('click', () => o.onSelect(id));
      e.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        ev.preventDefault();
        o.onSelect(id);
      });
      return e;
    };
    const cell = (Mx, id, g, sc, extra) => {
      const q = state(Mx, id, g);
      return bind(H('span', { class: 'cn-c' + clsOf(id, q) + (extra ? ' ' + extra : ''), style: '--a:' + (q.show ? Math.min(1, Math.abs(q.v) / sc) : 0).toFixed(3), 'data-cid': id }, q.text), Mx, id, q);
    };
    const lab = (tx) => H('span', { class: 'cn-gl' }, MC.fig.rich('$' + tx + '$'));

    // ---------- параметры
    const params = (Mx, g, title, sub) => {
      const gridOf = (key) => {
        const ids = parOf(Mx, key);
        const sc = big(Mx, [].concat(...ids), g);
        const tx = N.M(key, g ? 0 : Mx.t);
        return H('div', { class: 'cn-gb' }, lab(g ? N.dL(tx, Mx.t) : tx), H('div', { class: 'cn-g', style: '--cols:' + ids[0].length }, ...ids.flatMap((r) => r.map((id) => cell(Mx, id, g, sc)))));
      };
      const on = (q) => hl && hl.stage === 'p' && (hl.gate == null || hl.gate === q);
      const grp = (q, name, keys) => H('div', { class: 'gr-pg' + (on(q) ? ' hl' : '') }, H('span', { class: 'gr-pn' }, name), H('div', { class: 'rn-pb' }, keys.map(gridOf)));
      return H('div', { class: 'rn-par gr-par' + (hl && hl.stage === 'o' && phase === 'up' ? ' hl' : '') },
        H('div', { class: 'cn-sh' }, title, sub ? H('span', { class: 'rn-sub' }, sub) : null),
        H('div', { class: 'gr-pgs' }, C.gates.map((q) => grp(q, cap(GATE[p.kind][L3(lang)][q][0].replace(/^the /, '')), ['U' + q, 'W' + q, 'b' + q])), grp('y', X.out, ['V', 'by'])));
    };
    const box = H('div', { class: 'rn-net gr-net', role: 'group', 'aria-label': X.title[p.kind] + ': ' + X0.phase[phase] });
    if (phase === 'up') {
      box.classList.add('up');
      box.append(params(M, false, X0.before), H('span', { class: 'cn-arr', 'aria-hidden': 'true' }, '→'), params(MC.gatedQ.model(p, n + 1), false, X0.after, X0.sharedN(d.T)));
      return box;
    }

    // ---------- какие части нужны
    const st = hl && hl.stage;
    const part = {
      states: st !== 'p',
      cell: hl ? ['gate', 'cand', 'h'].includes(st) : live,
      params: hl ? st === 'p' : live,
    };
    let now = o.time || (hl && hl.time) || (grad ? d.T : 1);
    now = Math.min(d.T, Math.max(1, now));

    // ---------- лента состояний
    const states = () => {
      const T0 = J(d.T);
      const vec = (r, t) => (vecOf(M, r, t) ? vecOf(M, r, t).ids : []);
      const all = (r, g, from = 1) => big(M, [].concat(...Array.from({ length: d.T + 1 - from }, (_, k) => vec(r, k + from))), g);
      const rows = [];
      const mark = (r, t) => (hl && ((st === 'x' && r === 'x') || (st === 'h' && (r === 'h' || r === 'c') && (hl.time == null || hl.time === t)) || (st === 'o' && ['s', 'yh', 'd'].includes(r) && (hl.time == null || hl.time === t)) || (st === 'L' && r === 'L' && (hl.time == null || hl.time === t))) ? ' hl' : '');
      const add = (...row) => rows.push(row);
      const mk = (r, g, extra, from) => {
        const sc = all(r, g, from);
        return (t) => vec(r, t).map((id) => cell(M, id, g, sc, extra));
      };
      add('x', 'x_t', X.row.x, mk('x', false, grad ? 'plain' : ''));
      if (C.mem) add('c', 'c_t', X.row.c, mk('c', grad, '', 0));
      add('h', 'h_t', X.row.h, mk('h', grad, '', 0));
      if (grad) add('d', '\\delta^{y}', X.row.d, mk(M.lin ? 'yh' : 's', true));
      else {
        if (!M.lin) add('s', 's_t', X.row.s, mk('s', false));
        add('yh', '\\hat y_t', X.row.yh, mk('yh', false));
        add('y', 'y_t', X.row.y, mk('y', false, 'plain'));
        add('L', d.all ? 'L_t' : 'L', X.row.L, (t) => (d.outs.includes(t) ? [cell(M, d.all ? 'Lt.' + t : 'L', false, 1e9, 'loss')] : []));
      }
      const g = H('div', { class: 'gr-tape', style: '--t:' + (d.T + 1), role: 'group', 'aria-label': X.states });
      g.append(H('span', { class: 'gr-th' }), H('span', { class: 'gr-th' }, X.start), ...T0.map((t) => {
        if (!live || !o.onTime) return H('span', { class: 'gr-th' + (part.cell && t === now ? ' now' : '') }, MC.fig.rich('$t = ' + t + '$'));
        const b = H('button', { type: 'button', class: 'gr-th' + (t === now ? ' now' : ''), 'aria-pressed': String(t === now), title: X.pick(t), 'aria-label': X.pick(t) }, MC.fig.rich('$t = ' + t + '$'));
        b.addEventListener('click', () => o.onTime(t));
        return b;
      }));
      const wrapT = (tex) => (grad && !/delta|x_t/.test(tex) ? '\\tfrac{\\partial L}{\\partial ' + tex + '}' : tex);
      rows.slice().reverse().forEach(([r, tex, name, cells]) => {
        g.append(H('span', { class: 'gr-rl' }, MC.fig.rich('$' + wrapT(tex) + '$'), H('i', null, name)));
        [0, ...T0].forEach((t) => {
          const list = t || ['h', 'c'].includes(r) ? cells(t) : [];
          g.append(H('span', { class: 'gr-v' + (part.cell && t === now ? ' now' : '') + (list.length ? mark(r, t) : '') }, ...list));
        });
      });
      if (grad) {
        // сколько градиента дошло до каждого момента
        const r = C.mem ? 'c' : 'h';
        const nr = (t) => Math.sqrt(vec(r, t).reduce((q, id) => q + M.bar[id] ** 2, 0));
        const mx = Math.max(1e-12, ...T0.map(nr));
        const ok = T0.every((t) => vec(r, t).every((id) => known(M.BY[id].bar)));
        g.append(H('span', { class: 'gr-rl' }, H('i', null, X.row.len)), H('span', { class: 'gr-v' }), ...T0.map((t) => H('span', { class: 'rn-bar' + (ok ? '' : ' unk'), title: X.len(ok ? fmt(nr(t)) : '?') }, H('i', { style: '--w:' + (ok ? (nr(t) / mx).toFixed(4) : 0) }))));
      }
      const e = H('div', { class: 'gr-states' }, g);
      if (d.all && !grad) e.append(H('div', { class: 'rn-sum' + (st === 'L' && hl.time == null ? ' hl' : '') }, lab(M.BY.L.tex + ' = ' + M.BY.L.ftex), cell(M, 'L', false, 1e9, 'loss')));
      return e;
    };

    // ---------- ячейка изнутри
    const inside = () => {
      const Q = schemeOf(M, now, W - 2);
      const id0 = 'gr' + ++mid;
      const svg = S('svg', { class: 'gr-cell' + (grad ? ' bw' : ''), viewBox: '0 0 ' + Q.W + ' ' + Q.H, width: Q.W, height: Q.H, role: 'group', 'aria-label': X.inside(now) });
      const defs = S('defs');
      ['', 'road', 'x'].forEach((k) => {
        const m = S('marker', { id: id0 + k, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: k === 'road' ? 4.5 : 7, markerHeight: k === 'road' ? 4.5 : 7, orient: 'auto-start-reverse' });
        m.append(S('path', { d: 'M0 1L9 5L0 9Z', class: 'gr-tip ' + k }));
        defs.append(m);
      });
      svg.append(defs);
      Q.wires.forEach((w) => {
        const a = { d: 'M' + w.pts.map((q) => q.map((v) => Math.round(v * 10) / 10).join(' ')).join('L'), class: 'gr-w' + (w.kind ? ' ' + w.kind : '') };
        if (w.tip) a[grad ? 'marker-start' : 'marker-end'] = 'url(#' + id0 + (w.kind === 'h' ? '' : w.kind) + ')';
        svg.append(S('path', a));
      });
      const lit = (v) => {
        if (!hl) return false;
        if (st === 'cand') return ['m', 'k', 'a.' + C.cand].includes(v.r);
        if (st === 'gate') return /^[ag]\./.test(v.r) ? grad || C.mem || v.r[2] !== C.cand : v.r === 'k' ? grad || C.mem : grad && v.r === 'm';
        return ['h', 'c'].includes(v.r) && v.t === now;
      };
      Q.ops.forEach((q) => svg.append(S('circle', { cx: q.x, cy: q.y, r: q.k === 'tanh' ? 13 : q.r, class: 'gr-op' + (/[×+]/.test(q.k) ? '' : ' fn') }), S('text', { x: q.x, y: q.y + (/[×+]/.test(q.k) ? 5 : 3.5), class: 'gr-ot' + (q.k === 'tanh' ? ' sm' : '') }, q.k)));
      const tex = (v) => {
        // имя вектора без номера числа: f₂, aᶠ₂, c̃₂; в обратном проходе у сумм — δ
        const b = M.BY[v.ids[0]].nm;
        const t = S('text', { x: v.row ? v.x - v.w / 2 - 6 : v.x - CW / 2, y: v.row ? v.y + 4 : v.top - 5, class: 'gr-l' + (v.row ? ' r' : '') });
        const sup = v.r[0] === 'a' ? v.r[2] : '';
        t.append(S('tspan', { class: 'i' }, grad && v.r[0] === 'a' ? 'δ' : b.b));
        if (sup) t.append(S('tspan', { dy: -4, class: 's' }, sup));
        t.append(S('tspan', { dy: sup ? 7 : 3, class: 's' }, String(v.t)));
        return t;
      };
      Q.vecs.forEach((v) => {
        const g = grad && v.r !== 'x';
        const sc = big(M, v.ids, g);
        const isG = v.r[0] === 'g';
        const e = S('g', { class: 'gr-vec' + (lit(v) ? ' hl' : '') + (isG ? ' gate' : '') });
        if (lit(v)) e.append(S('rect', { x: v.x - CW / 2 - 4, y: v.top - 4, width: CW + 8, height: v.h + 8, rx: 5, class: 'gr-hl' }));
        e.append(tex(v));
        v.ids.forEach((id, i) => {
          const q = state(M, id, g);
          const x = v.row ? v.x - v.w / 2 + i * (CW + GAP) : v.x - CW / 2;
          const y = v.row ? v.top : v.top + i * (CH + GAP);
          const c = S('g', { class: 'gr-c' + clsOf(id, q) + (v.r === 'x' && grad ? ' plain' : ''), 'data-cid': id, style: '--a:' + (q.show && !(isG && !grad) ? Math.min(1, Math.abs(q.v) / sc) : 0).toFixed(3) });
          c.append(S('rect', { x, y, width: CW, height: CH, rx: 3, class: 'bg' }));
          if (isG && !grad && q.show) c.append(S('rect', { x: x + 1, y: y + 1, width: Math.max(0, (CW - 2) * q.v), height: CH - 2, rx: 2, class: 'fill' }));
          c.append(S('text', { x: x + CW / 2, y: y + 15.5 }, q.text));
          e.append(bind(c, M, id, q));
        });
        svg.append(e);
      });
      return H('div', { class: 'gr-in' }, H('div', { class: 'cn-sh' }, X.inside(now)), svg);
    };
    if (part.states) box.append(states());
    if (part.cell) box.append(inside());
    if (part.params) {
      const e = params(M, grad, X0.shared, X0.sharedN(d.T));
      if (hl) box.append(e);
      else {
        // в карточке — свёрнуты: главное — лента и ячейка; выбранный вес раскрывает панель
        const det = H('details', { class: 'gr-pd', open: parOpen || (sel && M.BY[sel].kind === 'param') ? '' : null }, H('summary', null, X0.shared, H('span', { class: 'rn-sub' }, X0.sharedN(d.T))), e);
        det.addEventListener('toggle', () => { parOpen = det.open; });
        e.querySelector('.cn-sh').remove();
        box.append(det);
      }
    }
    return box;
  }

  MC.gatedViews = { TXT, netSvg, schemeOf, CW, CH, CELL };
})(typeof window !== 'undefined' ? window : globalThis);
