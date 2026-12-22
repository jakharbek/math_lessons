/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: величины развёрнутой сети как граф (MC.rnnQ) — одна модель для рисунка, 3D-модели,
 * кликабельных формул (MC.nnSym) и блока «Что по чему» (MC.nnWbw). Чистая часть работает в Node.
 *
 *   model(p, n) — величины шага обучения n в виде, который понимает MC.nnWbw: узлы {id, kind: input | param | mid | out,
 *     role, tex, in, f, d, dtex, fw, bar, …}. id: x.t.j, h.0.i, u.i.j, w.i.j, b.i, v.i.j, c.i, z.t.i, h.t.i, o.t.i,
 *     yh.t.i (при линейном выходе o и ŷ — одна величина yh), y.t.i, Lt.t (ответ на каждом шаге), L. Время t — с 1.
 *     Общие веса — один узел: стрелки из u, w, b идут в z каждого шага времени, поэтому сумма по путям сама даёт
 *     сумму вкладов шагов (BPTT).
 *   Ключ кликабельной величины — id@n; градиент — g.id@n (для z и o это δ); вектор или матрица целиком — X.t, H.t, Z.t,
 *     O.t, Yh.t, Y.t, U, W, B, V, C (с тем же @n и g.); eta, tau, gn@n, kc@n.
 *   mark(tex, c), ctxOf(p, n), info(p, key, lang, K), nameTex(p, key) — адаптер MC.nnSym.ADAPT.rnn.
 *   layout(M, ширина) — схема «Что по чему»: столбец на шаг времени, снизу вверх x → z → h → (o) → ŷ → L_t; общий вес —
 *     точка на каждой своей стрелке. Адаптер MC.nnWbw.ADAPT.rnn.
 * Проверка — tests/js/rnntrainer.test.js (каждая производная — сдвигом, каждая карточка — на трёх языках).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const A = MC.nnArch.rnn;
  const { names, dims, yOf, runOf, ACTF, ACTD } = A;
  const R = String.raw;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const pick = (T, lang) => T[lang] || T.ru;
  /** Прибавка к имени: номер шага обучения. */
  const at = (id, n) => id + '@' + n;

  /* =================================================================================
   * Модель
   * ================================================================================= */
  function model(p, n = 0) {
    const s = p.rnn;
    const N = names(s);
    const d = N.dm;
    const r = runOf(s, n)[n];
    const net = r.net;
    const nodes = [];
    const BY = {};
    const add = (o) => {
      nodes.push(o);
      BY[o.id] = o;
      return o;
    };
    const sup = n ? '(' + n + ')' : '';
    const ix = (len, i) => (len > 1 ? String(i) : '');
    const lin = s.out === 'id';
    const outT = (t) => (d.all ? String(t) : '');
    const jn = (...a) => a.filter((x) => x !== '').join(',');
    const uk = (k) => (n ? k + '_' + (n - 1) : null);
    for (let t = 1; t <= d.T; t++) J(d.nI).forEach((j) => add({ id: 'x.' + t + '.' + j, kind: 'input', role: 'x', t, i: j, tex: N.xT(t, j), v: s.x[t - 1][j - 1], nm: { b: 'x', sup: '', sub: jn(String(t), ix(d.nI, j)) }, fw: null, bar: 'b' + t + '_' + n, grp: 'in' }));
    J(d.nH).forEach((i) => add({ id: 'h.0.' + i, kind: 'input', role: 'h0', t: 0, i, tex: N.hT(0, i, n), v: s.h0[i - 1], nm: { b: 'h', sup: '', sub: jn('0', ix(d.nH, i)) }, fw: null, bar: 'b1_' + n, grp: 'in' }));
    const yn = (t, i) => 'y.' + t + '.' + i;
    d.outs.forEach((t) => J(d.nO).forEach((i) => add({ id: yn(t, i), kind: 'input', role: 'y', t, i, tex: N.yT(t, i), v: yOf(s, t)[i - 1], nm: { b: 'y', sup: '', sub: jn(outT(t), ix(d.nO, i)) }, fw: null, bar: 'o_' + n, grp: 'y' })));
    const mat = (role, G, rr, cc, texf, fw, bar) => J(rr).forEach((i) => J(cc).forEach((j) => add({ id: role + '.' + i + '.' + j, kind: 'param', role, i, j, tex: texf(i, j, n), v: G[i - 1][j - 1], nm: { b: role, sup, sub: rr * cc > 1 ? '' + i + j : '' }, fw, bar, grp: role === 'v' ? 'po' : 'pc' })));
    const vec = (role, v, texf, fw, bar) => v.forEach((x, k) => add({ id: role + '.' + (k + 1), kind: 'param', role, i: k + 1, tex: texf(k + 1, n), v: x, nm: { b: role, sup, sub: ix(v.length, k + 1) }, fw, bar, grp: role === 'c' ? 'po' : 'pc' }));
    mat('u', net.U, d.nH, d.nI, N.uT, uk('uh'), 'gu_' + n);
    mat('w', net.W, d.nH, d.nH, N.wT, uk('uh'), 'gu_' + n);
    vec('b', net.b, N.bT, uk('uh'), 'gu_' + n);
    mat('v', net.V, d.nO, d.nH, N.vT, uk('uv'), 'gv_' + n);
    vec('c', net.c, N.cT, uk('uv'), 'gv_' + n);
    /** Линейная сумма: pairs — [вес, вход], затем сдвиг. */
    const linear = (o, pairs, b) => {
      o.in = [];
      o.d = {};
      o.dtex = {};
      o.pairs = pairs;
      o.bias = b;
      pairs.forEach(([w, a]) => {
        o.in.push(w, a);
        o.d[w] = (g) => g[a];
        o.d[a] = (g) => g[w];
        o.dtex[w] = BY[a].tex;
        o.dtex[a] = BY[w].tex;
      });
      o.in.push(b);
      o.d[b] = () => 1;
      o.dtex[b] = '1';
      o.f = (g) => pairs.reduce((q, [w, a]) => q + g[w] * g[a], 0) + g[b];
      return add(o);
    };
    const softs = [];
    const outs = [];
    const ys = [];
    const lts = [];
    for (let t = 1; t <= d.T; t++) {
      J(d.nH).forEach((i) => linear({ id: 'z.' + t + '.' + i, kind: 'mid', role: 'z', t, i, tex: N.zT(t, i, n), nm: { b: 'z', sup, sub: jn(String(t), ix(d.nH, i)) }, fw: 's' + t + '_' + n, bar: 'b' + t + '_' + n, grp: 't' + t },
        J(d.nI).map((j) => ['u.' + i + '.' + j, 'x.' + t + '.' + j]).concat(J(d.nH).map((j) => ['w.' + i + '.' + j, 'h.' + (t - 1) + '.' + j])), 'b.' + i));
      J(d.nH).forEach((i) => {
        const z = 'z.' + t + '.' + i;
        const me = 'h.' + t + '.' + i;
        const hT = N.hT(t, i, n);
        const zT = N.zT(t, i, n);
        add({
          id: me, kind: 'mid', role: 'h', t, i, tex: hT, act: s.act, in: [z], f: (g) => ACTF[s.act](g[z]), d: { [z]: (g) => ACTD[s.act](g[z], g[me]) },
          dtex: { [z]: s.act === 'relu' ? R`[\,${zT} > 0\,]` : s.act === 'sig' ? hT + '(1 - ' + hT + ')' : '1 - (' + hT + ')^{2}' },
          nm: { b: 'h', sup, sub: jn(String(t), ix(d.nH, i)) }, fw: 's' + t + '_' + n, bar: 'b' + t + '_' + n, grp: 't' + t,
        });
      });
      if (!d.outs.includes(t)) continue;
      const oid = (i) => (lin ? 'yh.' : 'o.') + t + '.' + i;
      J(d.nO).forEach((i) => linear({ id: oid(i), kind: 'mid', role: lin ? 'yh' : 'o', t, i, tex: N.oT(t, i, n), nm: { b: lin ? 'ŷ' : 'o', sup, sub: jn(outT(t), ix(d.nO, i)) }, fw: 'fo_' + n, bar: 'o_' + n, grp: 't' + t },
        J(d.nH).map((j) => ['v.' + i + '.' + j, 'h.' + t + '.' + j]), 'c.' + i));
      if (s.out === 'softmax') softs.push(J(d.nO).map(oid));
      if (!lin) {
        J(d.nO).forEach((i) => {
          const me = 'yh.' + t + '.' + i;
          const aT = N.yhT(t, i, n);
          const nd = { id: me, kind: 'mid', role: 'yh', t, i, tex: aT, act: s.out, nm: { b: 'ŷ', sup, sub: jn(outT(t), ix(d.nO, i)) }, fw: 'fo_' + n, bar: 'o_' + n, grp: 't' + t, in: [], d: {}, dtex: {} };
          if (s.out === 'softmax') {
            J(d.nO).forEach((k) => {
              nd.in.push(oid(k));
              nd.d[oid(k)] = (g) => g[me] * ((k === i ? 1 : 0) - g['yh.' + t + '.' + k]);
              nd.dtex[oid(k)] = k === i ? aT + '(1 - ' + aT + ')' : '-' + aT + N.yhT(t, k, n);
            });
            nd.f = (g) => {
              const m = Math.max(...J(d.nO).map((k) => g[oid(k)]));
              return Math.exp(g[oid(i)] - m) / J(d.nO).reduce((q, k) => q + Math.exp(g[oid(k)] - m), 0);
            };
          } else {
            nd.in = [oid(i)];
            nd.f = (g) => ACTF.sig(g[oid(i)]);
            nd.d[oid(i)] = (g) => g[me] * (1 - g[me]);
            nd.dtex[oid(i)] = aT + '(1 - ' + aT + ')';
          }
          add(nd);
        });
      }
      const yh = J(d.nO).map((i) => 'yh.' + t + '.' + i);
      const y = J(d.nO).map((i) => yn(t, i));
      outs.push(...yh);
      ys.push(...y);
      const L = { id: d.all ? 'Lt.' + t : 'L', kind: d.all ? 'mid' : 'out', role: d.all ? 'Lt' : 'L', t, tex: d.all ? N.LtT(t, n) : N.LT(n), in: yh.concat(y), d: {}, dtex: {}, nm: { b: 'L', sup, sub: d.all ? String(t) : '' }, fw: 'loss_' + n, bar: d.all ? 'loss_' + n : null, grp: 'L', yh, y };
      yh.forEach((h, k) => {
        const q = y[k];
        const hT = BY[h].tex;
        const yT = BY[q].tex;
        if (s.loss === 'bce') {
          L.d[h] = (g) => (g[h] - g[q]) / (g[h] * (1 - g[h]));
          L.d[q] = (g) => Math.log((1 - g[h]) / g[h]);
          L.dtex[h] = R`\frac{${hT} - ${yT}}{${hT}(1 - ${hT})}`;
          L.dtex[q] = R`\ln\frac{1 - ${hT}}{${hT}}`;
        } else if (s.loss === 'ce') {
          L.d[h] = (g) => -g[q] / g[h];
          L.d[q] = (g) => -Math.log(g[h]);
          L.dtex[h] = R`-\frac{${yT}}{${hT}}`;
          L.dtex[q] = R`-\ln ${hT}`;
        } else {
          L.d[h] = (g) => g[h] - g[q];
          L.d[q] = (g) => g[q] - g[h];
          L.dtex[h] = hT + ' - ' + yT;
          L.dtex[q] = '-(' + hT + ' - ' + yT + ')';
        }
      });
      L.f = (g) => A.lossOf(s.loss, yh.map((h) => g[h]), y.map((q) => g[q]));
      add(L);
      if (d.all) lts.push(L.id);
    }
    if (d.all) {
      const L = { id: 'L', kind: 'out', role: 'L', tex: N.LT(n), in: lts, d: {}, dtex: {}, nm: { b: 'L', sup, sub: '' }, fw: 'loss_' + n, bar: null, grp: 'L', f: (g) => lts.reduce((q, k) => q + g[k], 0) };
      lts.forEach((k) => {
        L.d[k] = () => 1;
        L.dtex[k] = '1';
      });
      add(L);
    }
    const M = { p, t: n, N, dm: d, s, lin, nodes, BY, ids: nodes.map((x) => x.id), outs, ys, lts, softs, loss: s.loss, anc: {}, run: r, defBot: 'w.1.1' };
    M.g = {};
    for (const x of nodes) M.g[x.id] = x.in ? x.f(M.g) : x.v;
    M.stages = () => stages(M);
    M.layout = (W) => layout(M, W);
    M.final = (bars, f) => {
      const L = '\\frac{\\partial ' + N.LT(n) + '}{\\partial ';
      const m = (role, rr, cc) => '\\begin{bmatrix}' + J(rr).map((i) => J(cc).map((j) => f(bars[role + '.' + i + '.' + j])).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
      const v = (role, k) => '\\begin{bmatrix}' + J(k).map((i) => f(bars[role + '.' + i])).join(' \\\\ ') + '\\end{bmatrix}';
      return [
        L + N.UM(n) + '} = ' + m('u', d.nH, d.nI) + ',\\quad ' + L + N.WM(n) + '} = ' + m('w', d.nH, d.nH) + ',\\quad ' + L + N.bV(n) + '} = ' + v('b', d.nH),
        L + N.VM(n) + '} = ' + m('v', d.nO, d.nH) + ',\\quad ' + L + N.cV(n) + '} = ' + v('c', d.nO),
      ];
    };
    return M;
  }
  /** Шаги обратного прохода: L, L_t, ŷ и y, o, затем V и c, время от T к 1 (h_t, z_t), общие U, W, b, данные x и h_0. */
  function stages(M) {
    const d = M.dm;
    const of = (f) => M.nodes.filter(f).map((x) => x.id);
    const out = [['L']];
    if (d.all) out.push(M.lts.slice());
    out.push(M.outs.concat(M.ys));
    if (!M.lin) out.push(of((x) => x.role === 'o'));
    out.push(of((x) => x.role === 'v' || x.role === 'c'));
    for (let t = d.T; t >= 1; t--) {
      out.push(of((x) => x.role === 'h' && x.t === t));
      out.push(of((x) => x.role === 'z' && x.t === t));
    }
    out.push(of((x) => ['u', 'w', 'b'].includes(x.role)));
    out.push(of((x) => x.role === 'x' || x.role === 'h0'));
    return out;
  }

  /* =================================================================================
   * Раскладка схемы «Что по чему»
   * ================================================================================= */
  function layout(M, W) {
    const d = M.dm;
    const cw = { x: 62, z: 78, o: 78, h: 78 };
    const yW = 44;
    const lossW = (t) => (d.outs.includes(t) ? 60 + d.nO * (yW + 6) : 0);
    const colW = J(d.T).map((t) => Math.max(d.nI * cw.x, d.nH * cw.z, d.outs.includes(t) ? d.nO * cw.o : 0, lossW(t)) + 46);
    const h0W = d.nH * 58 + 20;
    const need = h0W + colW.reduce((a, b) => a + b, 0);
    const extra = Math.max(0, W - need) / d.T;
    const pitch = 82;
    const rows = ['x', 'z', 'h'].concat(M.lin ? [] : ['o'], ['yh', 'Lt'], d.all ? ['L'] : []);
    const Hh = 34 + (rows.length - 1) * pitch + 34;
    const Y = {};
    rows.forEach((k, i) => (Y[k] = Hh - 34 - i * pitch));
    const P = {};
    const inst = [];
    const segs = [];
    const put = (id, x, y, w, shape = 'box', h = 38) => {
      const q = { x, y, w, h, shape };
      if (!P[id]) P[id] = q;
      inst.push({ id, p: q });
      return q;
    };
    J(d.nH).forEach((i) => put('h.0.' + i, 10 + 26 + (i - 1) * 58, Y.h, 50));
    let x0 = h0W;
    J(d.T).forEach((t) => {
      const w = colW[t - 1] + extra;
      const cx = x0 + w / 2 + 8;
      const row = (n, step, f) => J(n).forEach((i) => f(i, cx + (i - (n + 1) / 2) * step));
      row(d.nI, cw.x, (j, x) => put('x.' + t + '.' + j, x, Y.x, 52));
      row(d.nH, cw.z, (i, x) => put('z.' + t + '.' + i, x, Y.z, 56));
      row(d.nH, cw.h, (i, x) => put('h.' + t + '.' + i, x, Y.h, 56));
      if (d.outs.includes(t)) {
        if (!M.lin) row(d.nO, cw.o, (i, x) => put('o.' + t + '.' + i, x, Y.o, 56));
        row(d.nO, cw.o, (i, x) => put('yh.' + t + '.' + i, x, Y.yh, 56));
        const lw = lossW(t);
        const lx = cx - lw / 2 + 28;
        put(d.all ? 'Lt.' + t : 'L', lx, Y.Lt, 56);
        J(d.nO).forEach((i) => put('y.' + t + '.' + i, lx + 34 + (yW + 6) * (i - 0.5) + 6, Y.Lt, yW, 'box', 34));
      }
      x0 += w;
    });
    if (d.all) put('L', (P['Lt.1'].x + P['Lt.' + d.T].x) / 2, Y.L, 60);
    const edge = (p, tx, ty, pad) => {
      const dx = tx - p.x;
      const dy = ty - p.y;
      const sx = Math.abs(dx) > 1e-9 ? (p.w / 2 + pad) / Math.abs(dx) : Infinity;
      const sy = Math.abs(dy) > 1e-9 ? (p.h / 2 + pad) / Math.abs(dy) : Infinity;
      const k = Math.min(sx, sy);
      return [p.x + dx * k, p.y + dy * k];
    };
    const seg = (a, b, pairs, tip) => segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], pairs, tip });
    for (const n of M.nodes) {
      if (!n.in) continue;
      const b = P[n.id];
      if (n.pairs) {
        n.pairs.forEach(([w, a], k) => {
          const q = P[a];
          const rec = w[0] === 'w';
          const same = n.pairs.filter(([w2]) => w2[0] === w[0]);
          const pos = same.findIndex(([, a2]) => a2 === a);
          const f = same.length > 1 ? (rec ? 0.72 : 0.6) - (0.3 * pos) / (same.length - 1) : rec ? 0.55 : 0.5;
          const s1 = edge(q, b.x, b.y, 1);
          const s2 = edge(b, q.x, q.y, 3);
          const m = [s1[0] + (s2[0] - s1[0]) * f, s1[1] + (s2[1] - s1[1]) * f];
          seg(s1, m, [[a, n.id]], false);
          seg(m, s2, [[a, n.id], [w, n.id]], true);
          put(w, m[0], m[1], 0, 'dot', 0);
        });
        const pl = put(n.bias, b.x + b.w / 2 + 12, b.y - 27, 26, 'pill', 17);
        seg([pl.x - 6, pl.y + 9], [b.x + b.w / 2 - 6, b.y - b.h / 2 - 1], [[n.bias, n.id]], false);
        continue;
      }
      for (const q of n.in) {
        const a = P[q];
        seg(edge(a, b.x, b.y, 1), edge(b, a.x, a.y, 3), [[q, n.id]], true);
      }
    }
    // точки весов — поверх прямоугольников и стрелок
    inst.sort((a, b) => (a.p.shape === 'dot') - (b.p.shape === 'dot'));
    return { W: Math.round(Math.max(W, need)), H: Math.round(Hh), P, inst, segs, vert: false };
  }

  /* =================================================================================
   * Ключи и имена
   * ================================================================================= */
  const VEC = { X: 'x', H: 'h', Z: 'z', O: 'o', Yh: 'yh', Y: 'y' };
  const PAR = { U: 'u', W: 'w', B: 'b', V: 'v', C: 'c' };
  function parse(key) {
    const m = /^(g\.)?([^@]+)(?:@(\d+))?$/.exec(key);
    if (!m) return null;
    const q = m[2].split('.');
    return { g: !!m[1], id: m[2], T: q[0], t: q.length > 1 ? +q[1] : null, q, n: +(m[3] || 0) };
  }
  /** Элементы вектора или матрицы: строки id. */
  function elems(d, id) {
    const [T, t] = id.split('.');
    const size = { X: d.nI, H: d.nH, Z: d.nH, O: d.nO, Yh: d.nO, Y: d.nO }[T];
    if (VEC[T]) return J(size).map((i) => [VEC[T] + '.' + t + '.' + i]);
    if (T === 'B') return J(d.nH).map((i) => ['b.' + i]);
    if (T === 'C') return J(d.nO).map((i) => ['c.' + i]);
    const [r, c] = { U: [d.nH, d.nI], W: [d.nH, d.nH], V: [d.nO, d.nH] }[T];
    return J(r).map((i) => J(c).map((j) => PAR[T] + '.' + i + '.' + j));
  }
  /** TeX самой величины (без градиента). */
  function plainTex(s, id, n) {
    const N = names(s);
    const [T, a, b] = id.split('.');
    const t = +a;
    const i = +b;
    switch (T) {
      case 'x': return N.xT(t, i);
      case 'y': return N.yT(t, i);
      case 'h': return N.hT(t, i, n);
      case 'z': return N.zT(t, i, n);
      case 'o': return N.oT(t, i, n);
      case 'yh': return N.yhT(t, i, n);
      case 'u': return N.uT(t, i, n);
      case 'w': return N.wT(t, i, n);
      case 'v': return N.vT(t, i, n);
      case 'b': return N.bT(t, n);
      case 'c': return N.cT(t, n);
      case 'Lt': return N.LtT(t, n);
      case 'L': return N.LT(n);
      case 'X': return N.xV(t);
      case 'H': return N.hV(t, n);
      case 'Z': return N.zV(t, n);
      case 'O': return N.oV(t, n);
      case 'Yh': return N.yhV(t, n);
      case 'Y': return N.yV(t);
      case 'U': return N.UM(n);
      case 'W': return N.WM(n);
      case 'V': return N.VM(n);
      case 'B': return N.bV(n);
      case 'C': return N.cV(n);
      case 'eta': return '\\eta';
      case 'tau': return '\\tau';
      case 'gn': return N.gnT(n);
      case 'kc': return N.kcT(n);
      default: return id;
    }
  }
  function nameTex(p, key) {
    const k = parse(key);
    const s = p.rnn;
    if (!k.g) return plainTex(s, k.id, k.n);
    const N = names(s);
    const lin = s.out === 'id';
    if (k.T === 'z') return N.dT(k.t, +k.q[2], k.n);
    if (k.T === 'Z') return N.dV(k.t, k.n);
    if (k.T === 'o' || (lin && k.T === 'yh')) return N.dOT(k.t, +k.q[2], k.n);
    if (k.T === 'O' || (lin && k.T === 'Yh')) return N.dOV(k.t, k.n);
    return '\\frac{\\partial ' + N.LT(k.n) + '}{\\partial ' + plainTex(s, k.id, k.n) + '}';
  }

  /* =================================================================================
   * Разметка формул
   * ================================================================================= */
  const DICT = new WeakMap();
  const updOf = (p) => {
    const G = MC.rnnTrainer && MC.rnnTrainer._pure;
    return Math.max(1, G && G.updatesOf ? G.updatesOf(p) : p.rnn.steps || 0);
  };
  /** Словарь «TeX величины → ключ» для шагов обучения 0…U; сначала числа, затем векторы (у размера 1 запись одна). */
  function dict(p) {
    const U = updOf(p);
    const c = DICT.get(p.rnn);
    if (c && c.U >= U) return c;
    const s = p.rnn;
    const d = dims(s);
    const map = new Map();
    const put = (id, n) => {
      const key = at(id, n);
      const tex = plainTex(s, id, n);
      if (!map.has(tex)) map.set(tex, key);
    };
    const grad = (id, n) => {
      const key = 'g.' + at(id, n);
      const tex = nameTex(p, key);
      if (!tex.startsWith('\\frac') && !map.has(tex)) map.set(tex, key);
    };
    const ids = model(p, 0).ids;
    const vs = [];
    J(d.T).forEach((t) => {
      vs.push('X.' + t, 'Z.' + t, 'H.' + t);
      if (d.outs.includes(t)) vs.push('Yh.' + t, 'Y.' + t);
      if (d.outs.includes(t) && s.out !== 'id') vs.push('O.' + t);
    });
    vs.push('H.0', 'U', 'W', 'B', 'V', 'C');
    for (let n = 0; n <= U; n++) {
      ids.forEach((id) => put(id, n));
      ids.forEach((id) => /^(z|o|yh)\./.test(id) && grad(id, n));
      vs.forEach((id) => put(id, n));
      vs.forEach((id) => /^(Z|O|Yh)\./.test(id) && grad(id, n));
      put('gn', n);
      put('kc', n);
    }
    put('eta', 0);
    put('tau', 0);
    const list = [...map].sort((a, b) => b[0].length - a[0].length);
    const res = { U, map, list, first: {} };
    list.forEach((e) => (res.first[e[0][0]] = res.first[e[0][0]] || []).push(e));
    DICT.set(s, res);
    return res;
  }
  function brace(s, i) {
    let q = 0;
    for (let k = i; k < s.length; k++) {
      if (s[k] === '{') q++;
      else if (s[k] === '}' && !--q) return k;
    }
    return -1;
  }
  const isL = (ch) => /[A-Za-z]/.test(ch || '');
  const ctxOf = (p, n) => ({ ad: ADAPT, p, t: n || 0 });
  const wrap = (out, key, s) => {
    const w = '\\htmlData{nn=' + key + '}{' + s + '}';
    return /(\\[A-Za-z]+|[\^_])\s*$/.test(out) ? '{' + w + '}' : w;
  };
  function mark(src, c) {
    const D = dict(c.p);
    const S = String(src || '');
    let out = '';
    let i = 0;
    while (i < S.length) {
      if (S.startsWith('\\frac{', i)) {
        const e1 = brace(S, i + 5);
        const e2 = e1 > 0 && S[e1 + 1] === '{' ? brace(S, e1 + 1) : -1;
        if (e2 > 0) {
          const g1 = S.slice(i + 6, e1);
          const g2 = S.slice(e1 + 2, e2);
          const lm = /^\\partial L(?:\^\{\((\d+)\)\})?$/.exec(g1.trim());
          const arg = lm && /^\\partial /.test(g2.trim()) ? g2.trim().slice(9).trim() : null;
          const hit = arg && D.map.get(arg);
          if (hit) {
            // знаменатель пишется без номера шага: номер — у L, а если нет и там — у контекста
            const n = lm[1] != null ? +lm[1] : c.t;
            const k = parse(hit);
            const own = k.n || n;
            const id = at(k.id, own);
            out += wrap(out, 'g.' + id, '\\frac{\\partial \\htmlData{nn=L@' + own + '}{' + g1.trim().slice(9) + '}}{\\partial \\htmlData{nn=' + id + '}{' + arg + '}}');
          } else out += '\\frac{' + mark(g1, c) + '}{' + mark(g2, c) + '}';
          i = e2 + 1;
          continue;
        }
      }
      const grp = /^\\(text|operatorname|mathrm|begin|end|mathsf|htmlData)\{/.exec(S.slice(i, i + 20));
      if (grp) {
        let e = brace(S, i + grp[0].length - 1);
        if (grp[1] === 'htmlData' && S[e + 1] === '{') e = brace(S, e + 1);
        if (e > 0) {
          out += S.slice(i, e + 1);
          i = e + 1;
          continue;
        }
      }
      if (S[i] === '\\' || !isL(S[i - 1])) {
        const hit = (D.first[S[i]] || []).find(([tex]) => {
          if (!S.startsWith(tex, i)) return false;
          const nx = S.slice(i + tex.length);
          return !(isL(tex[tex.length - 1]) && isL(nx[0])) && nx[0] !== '_' && !nx.startsWith('^{(') && !nx.startsWith('^{\\circ');
        });
        if (hit && !/\\(bar|overline|tilde)\{?\s*$/.test(out)) {
          out += wrap(out, hit[1], hit[0]);
          i += hit[0].length;
          continue;
        }
      }
      if (S[i] === '\\') {
        const m = /^\\([A-Za-z]+|.)/.exec(S.slice(i));
        out += m ? m[0] : '\\';
        i += m ? m[0].length : 1;
        continue;
      }
      out += S[i++];
    }
    return out;
  }

  /* =================================================================================
   * Карточка величины
   * ================================================================================= */
  const TX = {
    ru: {
      kind: {
        x: 'Вход', h0: 'Начальное состояние', y: 'Правильный ответ', u: 'Вес входа', w: 'Вес памяти', v: 'Вес выхода', b: 'Сдвиг ячейки', c: 'Сдвиг выхода',
        z: 'Сумма ячейки', h: 'Скрытое состояние', o: 'Выход до активации', yh: 'Ответ сети', Lt: 'Потери шага времени', L: 'Потери', eta: 'Темп обучения', tau: 'Порог обрезки', gn: 'Норма градиента', kc: 'Множитель обрезки',
        U: 'Матрица входа', W: 'Матрица памяти', V: 'Матрица выхода', B: 'Сдвиги ячейки', C: 'Сдвиги выхода', X: 'Вход шага времени', H: 'Скрытое состояние', Z: 'Суммы ячейки', O: 'Выходы до активации', Yh: 'Ответ сети', Y: 'Правильный ответ',
        g: 'Градиент', dz: 'Ошибка ячейки δ', dO: 'Ошибка выхода δ°',
      },
      what: {
        x: (t) => 'Что сеть читает на шаге времени ' + t + '. Это данные: обучение их не меняет.',
        h0: () => 'Память сети до первого входа. Её задают заранее, обычно нулями.',
        y: (t, all) => (all ? 'Правильный ответ для шага времени ' + t + '. С ним сравнивают $\\hat y$.' : 'Правильный ответ для всей последовательности. С ним сравнивают $\\hat y$.'),
        u: (i, j) => 'С каким весом вход ' + j + ' входит в сумму нейрона состояния ' + i + '. Вес один и тот же на всех шагах времени.',
        w: (i, j) => 'С каким весом нейрон ' + i + ' слышит прошлое состояние нейрона ' + j + '. Именно через этот вес сеть помнит. Он один и тот же на всех шагах времени.',
        v: (i, j) => 'С каким весом состояние ' + j + ' входит в выход ' + i + '.',
        b: () => 'Число, которое прибавляется к сумме ячейки на каждом шаге времени — одно и то же.',
        c: () => 'Число, которое прибавляется к выходу.',
        z: (t) => 'Новое ($\\mathbf x_' + t + '$) и прошлое ($\\mathbf h_{' + (t - 1) + '}$), сложенные с весами, — до активации.',
        h: (t, T, out) => 'Память сети после шага времени ' + t + '. ' + (t < T ? (out ? 'Она идёт и в ответ, и на следующий шаг.' : 'Она идёт только на следующий шаг.') : 'Это последнее состояние: из него получается ответ.'),
        o: () => 'Выход до последней активации: веса $V$ на состояние плюс сдвиг.',
        yh: (t, all) => (all ? 'Что сеть отвечает на шаге времени ' + t + '.' : 'Что сеть отвечает, прочитав всю последовательность.'),
        Lt: (t) => 'Насколько ответ шага ' + t + ' далёк от правильного.',
        L: (all) => (all ? 'Одно число — сумма потерь по всем шагам времени. Обучение уменьшает именно его.' : 'Одно число — насколько ответ далёк от правильного. Обучение уменьшает именно его.'),
        eta: () => 'Какую долю градиента берут в шаг.',
        tau: () => 'Наибольшая разрешённая длина градиента.',
        gn: () => 'Длина вектора из градиентов всех параметров сразу.',
        kc: () => 'Во сколько раз укорачивают градиент: 1, если он не длиннее порога.',
        par: (r, c) => 'Все веса вместе: ' + r + ' × ' + c + '. Матрица одна на всю последовательность.',
        vec: () => 'Все числа столбцом.',
        gp: (cell) => (cell ? 'Наклон потерь по этому параметру. Параметр общий, поэтому вклады всех шагов времени складываются.' : 'Наклон потерь по этому параметру: как изменятся потери, если его чуть увеличить.'),
        gz: (t) => 'Как меняются потери при малом изменении суммы ячейки на шаге ' + t + '. Из δ получаются градиенты $U$, $W$, $\\mathbf b$ и ошибка предыдущего шага.',
        go: () => 'Как меняются потери при малом изменении выхода. С этого числа начинается обратный проход.',
        gh: (t, two, last) => 'Как меняются потери при малом изменении состояния $h_' + t + '$. ' + (two ? 'Путей два: через ответ этого шага и через следующее состояние — их вклады складываются.' : last ? 'Путь один: через ответ этого шага.' : 'Путь один: через следующее состояние.'),
        gd: () => 'Чувствительность потерь к данным: обучение их не меняет, но так видно, что повлияло на ошибку сильнее.',
      },
      init: 'Начальное значение из условия задачи.',
      simple: 'Выход и потери подобраны так, что производные сокращаются: $\\delta^{\\circ} = \\hat y - y$.',
      relu0: 'Нейрон выключен: $z \\le 0$, поэтому $\\varphi\' = 0$ и ошибка через него не проходит.',
      grp: { in: 'Данные', pc: 'Параметры ячейки', po: 'Параметры выхода', y: 'Ответы', L: 'Потери', t: (t) => 'Шаг времени ' + t },
      wbw: {
        hint: 'Каждая величина развёрнутой сети — узел схемы: столбец — шаг времени, снизу вверх — от входа к потерям. Стрелки берутся из формул: $z_t = Ux_t + Wh_{t-1} + b$ даёт стрелки из $x_t$, $h_{t-1}$ и весов. Общий вес — одна величина, хотя точек у него несколько: на каждой стрелке, где он умножает. Выберите верхнюю величину $T$ и нижнюю $B$: тренажёр найдёт все пути, перемножит локальные производные вдоль каждого и сложит вклады. Для общего веса это и есть обратное распространение во времени.',
        xNote: 'Входы $x_t$ и начальное состояние $h_0$ — данные: их накопленные показывают, как потери откликаются на них, но обучение меняет только $U$, $W$, $b$, $V$, $c$.',
        fin: 'Последние накопленные — градиент по параметрам, ровно те $\\partial L/\\partial U$, $\\partial L/\\partial W$, $\\partial L/\\partial V$ и сдвиги, что в шагах задачи. Накопленные для $z_t$ — ошибки ячейки: $\\bar z_t = \\delta_t$.',
      },
    },
    en: {
      kind: {
        x: 'Input', h0: 'Initial state', y: 'Correct answer', u: 'Input weight', w: 'Memory weight', v: 'Output weight', b: 'Bias of the cell', c: 'Bias of the output',
        z: 'Sum of the cell', h: 'Hidden state', o: 'Output before the activation', yh: 'Network’s answer', Lt: 'Loss of the time step', L: 'Loss', eta: 'Learning rate', tau: 'Clipping threshold', gn: 'Gradient norm', kc: 'Clipping factor',
        U: 'Input matrix', W: 'Memory matrix', V: 'Output matrix', B: 'Biases of the cell', C: 'Biases of the output', X: 'Input of the time step', H: 'Hidden state', Z: 'Sums of the cell', O: 'Outputs before the activation', Yh: 'Network’s answer', Y: 'Correct answer',
        g: 'Gradient', dz: 'Error of the cell δ', dO: 'Output error δ°',
      },
      what: {
        x: (t) => 'What the network reads at time step ' + t + '. This is data: training does not change it.',
        h0: () => 'The memory of the network before the first input. It is set in advance, usually to zeros.',
        y: (t, all) => (all ? 'The correct answer for time step ' + t + '. $\\hat y$ is compared with it.' : 'The correct answer for the whole sequence. $\\hat y$ is compared with it.'),
        u: (i, j) => 'The weight with which input ' + j + ' enters the sum of state neuron ' + i + '. The weight is the same at all time steps.',
        w: (i, j) => 'The weight with which neuron ' + i + ' hears the previous state of neuron ' + j + '. This is the weight the network remembers through. It is the same at all time steps.',
        v: (i, j) => 'The weight with which state ' + j + ' enters output ' + i + '.',
        b: () => 'A number added to the sum of the cell at every time step — always the same.',
        c: () => 'A number added to the output.',
        z: (t) => 'The new ($\\mathbf x_' + t + '$) and the past ($\\mathbf h_{' + (t - 1) + '}$) added with weights, before the activation.',
        h: (t, T, out) => 'The memory of the network after time step ' + t + '. ' + (t < T ? (out ? 'It goes both into the answer and to the next step.' : 'It goes only to the next step.') : 'This is the last state: the answer is made from it.'),
        o: () => 'The output before the last activation: the weights $V$ times the state plus the bias.',
        yh: (t, all) => (all ? 'What the network answers at time step ' + t + '.' : 'What the network answers after reading the whole sequence.'),
        Lt: (t) => 'How far the answer of step ' + t + ' is from the correct one.',
        L: (all) => (all ? 'One number — the sum of the losses over all time steps. Training decreases exactly this number.' : 'One number — how far the answer is from the correct one. Training decreases exactly this number.'),
        eta: () => 'What fraction of the gradient is taken into a step.',
        tau: () => 'The largest allowed length of the gradient.',
        gn: () => 'The length of the vector of the gradients of all parameters at once.',
        kc: () => 'How many times the gradient is shortened: 1 if it is not longer than the threshold.',
        par: (r, c) => 'All weights together: ' + r + ' × ' + c + '. There is one matrix for the whole sequence.',
        vec: () => 'All numbers as a column.',
        gp: (cell) => (cell ? 'The slope of the loss along this parameter. The parameter is shared, so the contributions of all time steps add up.' : 'The slope of the loss along this parameter: how the loss changes if it grows a little.'),
        gz: (t) => 'How the loss changes under a small change of the sum of the cell at step ' + t + '. The gradients of $U$, $W$, $\\mathbf b$ and the error of the previous step come from δ.',
        go: () => 'How the loss changes under a small change of the output. The backward pass starts from this number.',
        gh: (t, two, last) => 'How the loss changes under a small change of the state $h_' + t + '$. ' + (two ? 'There are two paths: through the answer of this step and through the next state — their contributions add up.' : last ? 'There is one path: through the answer of this step.' : 'There is one path: through the next state.'),
        gd: () => 'The sensitivity of the loss to the data: training does not change them, but this shows what affected the error more.',
      },
      init: 'The initial value from the problem.',
      simple: 'The output and the loss are chosen so that the derivatives cancel: $\\delta^{\\circ} = \\hat y - y$.',
      relu0: 'The neuron is off: $z \\le 0$, so $\\varphi\' = 0$ and the error does not pass through it.',
      grp: { in: 'Data', pc: 'Cell parameters', po: 'Output parameters', y: 'Answers', L: 'Loss', t: (t) => 'Time step ' + t },
      wbw: {
        hint: 'Every quantity of the unrolled network is a node of the diagram: a column is a time step, from bottom to top — from the input to the loss. The arrows come from the formulas: $z_t = Ux_t + Wh_{t-1} + b$ gives the arrows from $x_t$, $h_{t-1}$ and the weights. A shared weight is one quantity although it has several dots: one on every arrow where it multiplies. Pick the top quantity $T$ and the bottom one $B$: the trainer finds all paths, multiplies the local derivatives along each one and adds up the contributions. For a shared weight this is exactly backpropagation through time.',
        xNote: 'The inputs $x_t$ and the initial state $h_0$ are data: their accumulated derivatives show how the loss responds to them, but training changes only $U$, $W$, $b$, $V$, $c$.',
        fin: 'The last accumulated ones are the gradient with respect to the parameters, exactly the $\\partial L/\\partial U$, $\\partial L/\\partial W$, $\\partial L/\\partial V$ and the biases from the steps of the problem. The accumulated ones for $z_t$ are the errors of the cell: $\\bar z_t = \\delta_t$.',
      },
    },
    uz: {
      kind: {
        x: 'Kirish', h0: 'Boshlang‘ich holat', y: 'To‘g‘ri javob', u: 'Kirish vazni', w: 'Xotira vazni', v: 'Chiqish vazni', b: 'Yacheyka siljishi', c: 'Chiqish siljishi',
        z: 'Yacheyka yig‘indisi', h: 'Yashirin holat', o: 'Aktivatsiyagacha chiqish', yh: 'Tarmoq javobi', Lt: 'Vaqt qadami yo‘qotishi', L: 'Yo‘qotish', eta: 'O‘rganish tezligi', tau: 'Qirqish chegarasi', gn: 'Gradiyent normasi', kc: 'Qirqish ko‘paytuvchisi',
        U: 'Kirish matritsasi', W: 'Xotira matritsasi', V: 'Chiqish matritsasi', B: 'Yacheyka siljishlari', C: 'Chiqish siljishlari', X: 'Vaqt qadami kirishi', H: 'Yashirin holat', Z: 'Yacheyka yig‘indilari', O: 'Aktivatsiyagacha chiqishlar', Yh: 'Tarmoq javobi', Y: 'To‘g‘ri javob',
        g: 'Gradiyent', dz: 'Yacheyka xatosi δ', dO: 'Chiqish xatosi δ°',
      },
      what: {
        x: (t) => 'Tarmoq ' + t + '-vaqt qadamida o‘qiydigan narsa. Bu ma’lumot: o‘qitish uni o‘zgartirmaydi.',
        h0: () => 'Birinchi kirishgacha tarmoq xotirasi. U oldindan beriladi, odatda nollar.',
        y: (t, all) => (all ? t + '-vaqt qadami uchun to‘g‘ri javob. $\\hat y$ u bilan solishtiriladi.' : 'Butun ketma-ketlik uchun to‘g‘ri javob. $\\hat y$ u bilan solishtiriladi.'),
        u: (i, j) => j + '-kirish ' + i + '-holat neyroni yig‘indisiga qanday vazn bilan kirishi. Vazn barcha vaqt qadamlarida bir xil.',
        w: (i, j) => i + '-neyron ' + j + '-neyronning oldingi holatini qanday vazn bilan eshitishi. Tarmoq aynan shu vazn orqali eslab qoladi. U barcha vaqt qadamlarida bir xil.',
        v: (i, j) => j + '-holat ' + i + '-chiqishga qanday vazn bilan kirishi.',
        b: () => 'Har vaqt qadamida yacheyka yig‘indisiga qo‘shiladigan son — doim bir xil.',
        c: () => 'Chiqishga qo‘shiladigan son.',
        z: (t) => 'Yangi ($\\mathbf x_' + t + '$) va o‘tgan ($\\mathbf h_{' + (t - 1) + '}$) vaznlar bilan qo‘shilgan — aktivatsiyagacha.',
        h: (t, T, out) => t + '-vaqt qadamidan keyingi tarmoq xotirasi. ' + (t < T ? (out ? 'U javobga ham, keyingi qadamga ham boradi.' : 'U faqat keyingi qadamga boradi.') : 'Bu oxirgi holat: javob undan olinadi.'),
        o: () => 'Oxirgi aktivatsiyagacha chiqish: $V$ vaznlar holatga ko‘paytiriladi va siljish qo‘shiladi.',
        yh: (t, all) => (all ? 'Tarmoqning ' + t + '-vaqt qadamidagi javobi.' : 'Butun ketma-ketlikni o‘qib bo‘lgandan keyingi tarmoq javobi.'),
        Lt: (t) => t + '-qadam javobi to‘g‘risidan qanchalik uzoqligi.',
        L: (all) => (all ? 'Bitta son — barcha vaqt qadamlari bo‘yicha yo‘qotishlar yig‘indisi. O‘qitish aynan shuni kamaytiradi.' : 'Bitta son — javob to‘g‘risidan qanchalik uzoqligi. O‘qitish aynan shuni kamaytiradi.'),
        eta: () => 'Qadamga gradiyentning qancha ulushi olinishi.',
        tau: () => 'Gradiyentning ruxsat etilgan eng katta uzunligi.',
        gn: () => 'Barcha parametrlar gradiyentlaridan tuzilgan vektor uzunligi.',
        kc: () => 'Gradiyent necha marta qisqartirilishi: chegaradan uzun bo‘lmasa, 1.',
        par: (r, c) => 'Barcha vaznlar birga: ' + r + ' × ' + c + '. Butun ketma-ketlik uchun bitta matritsa.',
        vec: () => 'Barcha sonlar ustun qilib yozilgan.',
        gp: (cell) => (cell ? 'Yo‘qotishning shu parametr bo‘yicha qiyaligi. Parametr umumiy, shuning uchun barcha vaqt qadamlari hissalari qo‘shiladi.' : 'Yo‘qotishning shu parametr bo‘yicha qiyaligi: uni biroz oshirsak, yo‘qotish qanday o‘zgaradi.'),
        gz: (t) => t + '-qadamdagi yacheyka yig‘indisi biroz o‘zgarganda yo‘qotish qanday o‘zgarishi. $U$, $W$, $\\mathbf b$ gradiyentlari va oldingi qadam xatosi δ dan olinadi.',
        go: () => 'Chiqish biroz o‘zgarganda yo‘qotish qanday o‘zgarishi. Teskari o‘tish shu sondan boshlanadi.',
        gh: (t, two, last) => '$h_' + t + '$ holat biroz o‘zgarganda yo‘qotish qanday o‘zgarishi. ' + (two ? 'Yo‘l ikkita: shu qadam javobi orqali va keyingi holat orqali — hissalari qo‘shiladi.' : last ? 'Yo‘l bitta: shu qadam javobi orqali.' : 'Yo‘l bitta: keyingi holat orqali.'),
        gd: () => 'Yo‘qotishning ma’lumotlarga sezgirligi: o‘qitish ularni o‘zgartirmaydi, lekin xatoga nima ko‘proq ta’sir qilgani ko‘rinadi.',
      },
      init: 'Masala shartidagi boshlang‘ich qiymat.',
      simple: 'Chiqish va yo‘qotish shunday tanlanganki, hosilalar qisqaradi: $\\delta^{\\circ} = \\hat y - y$.',
      relu0: 'Neyron o‘chiq: $z \\le 0$, shuning uchun $\\varphi\' = 0$ va xato u orqali o‘tmaydi.',
      grp: { in: 'Ma’lumotlar', pc: 'Yacheyka parametrlari', po: 'Chiqish parametrlari', y: 'Javoblar', L: 'Yo‘qotish', t: (t) => t + '-vaqt qadami' },
      wbw: {
        hint: 'Yoyilgan tarmoqning har bir kattaligi — sxema tuguni: ustun — vaqt qadami, pastdan yuqoriga — kirishdan yo‘qotishga. Strelkalar formulalardan olinadi: $z_t = Ux_t + Wh_{t-1} + b$ formulasi $x_t$, $h_{t-1}$ va vaznlardan strelkalar beradi. Umumiy vazn — bitta kattalik, garchi nuqtalari bir nechta bo‘lsa ham: u ko‘paytiradigan har bir strelkada bittadan. Ustki $T$ va ostki $B$ kattalikni tanlang: trenajyor barcha yo‘llarni topadi, har biri bo‘ylab mahalliy hosilalarni ko‘paytiradi va hissalarni qo‘shadi. Umumiy vazn uchun bu aynan vaqt bo‘ylab teskari tarqalishdir.',
        xNote: '$x_t$ kirishlar va $h_0$ boshlang‘ich holat — ma’lumotlar: ularning yig‘ilgan hosilalari yo‘qotish ularga qanday javob berishini ko‘rsatadi, lekin o‘qitish faqat $U$, $W$, $b$, $V$, $c$ ni o‘zgartiradi.',
        fin: 'Oxirgi yig‘ilgan hosilalar — parametrlar bo‘yicha gradiyent, masala qadamlaridagi aynan o‘sha $\\partial L/\\partial U$, $\\partial L/\\partial W$, $\\partial L/\\partial V$ va siljishlar. $z_t$ uchun yig‘ilgan hosilalar — yacheyka xatolari: $\\bar z_t = \\delta_t$.',
      },
    },
  };
  const MODELS = new WeakMap();
  /** Модель шага n с накопленными ∂L/∂· (из памяти: карточки и рисунок спрашивают её часто). */
  function modelOf(p, n) {
    let m = MODELS.get(p.rnn);
    if (!m) MODELS.set(p.rnn, (m = new Map()));
    if (!m.has(n)) {
      const M = model(p, n);
      const bar = { L: 1 };
      const uses = {};
      M.nodes.forEach((x) => (x.in || []).forEach((q) => (uses[q] = uses[q] || []).push(x.id)));
      for (const st of stages(M).slice(1)) for (const id of st) bar[id] = (uses[id] || []).reduce((q, c) => q + bar[c] * M.BY[c].d[id](M.g), 0);
      M.bar = bar;
      M.uses = uses;
      m.set(n, M);
    }
    return m.get(n);
  }
  const factor = (x) => (MC.nnWbw ? MC.nnWbw.factor(x) : / [+-] /.test(x) ? '\\left(' + x + '\\right)' : x);

  /** Карточка величины — формат MC.nnSym.info. */
  function info(p, key0, lang, K) {
    const k = parse(key0);
    if (!k) return null;
    const s = p.rnn;
    const X = pick(TX, lang);
    const d = dims(s);
    const U = updOf(p);
    const { T, t, id, n } = k;
    const data = ['x', 'y', 'X', 'Y', 'eta', 'tau'].includes(T) || ((T === 'h' || T === 'H') && t === 0);
    const isG = k.g || T === 'gn' || T === 'kc';
    if (n > U || (isG && n > U - 1)) return null;
    if (T === 'tau' && !(s.clip > 0)) return null;
    if ((T === 'gn' || T === 'kc') && !(s.clip > 0)) return null;
    const M = modelOf(p, n);
    const vecT = !!(VEC[T] || PAR[T]);
    if (!vecT && !['eta', 'tau', 'gn', 'kc'].includes(T) && !M.BY[id]) return null;
    const dg = (x, q) => (x && Math.abs(x) < 0.01 ? Math.max(q, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : q);
    const nt = (x, q = 4) => K.ntex(x, lang, dg(x, q));
    const pn = (x, q = 4) => K.pn(x, lang, dg(x, q));
    const nn = data && !k.g ? 0 : n;
    const key = (k.g ? 'g.' : '') + id + (['eta', 'tau'].includes(T) ? '@0' : '@' + nn);
    const NM = (q) => nameTex(p, q);
    const me = NM((k.g ? 'g.' : '') + at(id, n));
    const out = { key, name: me, kind: '', what: '', value: null, shape: '', step: null, from: [], parts: [], used: [], concepts: [], notes: [], iter: data && !k.g ? null : n, tag: k.g ? 'g' : T };
    const bmx = (rows) => (rows.length === 1 && rows[0].length === 1 ? rows[0][0] : '\\begin{bmatrix}' + rows.map((r) => r.join(' & ')).join(' \\\\ ') + '\\end{bmatrix}');
    const gk = (q) => 'g.' + at(q, n);
    const vk = (q) => at(q, n);

    // ----- векторы и матрицы целиком
    if (vecT) {
      const E = elems(d, id);
      if (!E.every((r) => r.every((q) => M.BY[q]))) return null;
      const src = k.g ? M.bar : M.g;
      const rows = E.map((r) => r.map((q) => nt(src[q])));
      const role = E[0][0].split('.')[0];
      out.value = bmx(rows);
      out.shape = E.length + '\\times ' + E[0].length;
      const N = M.N;
      const one = (a, b) => a * b === 1;
      const TT = (tex, o) => (o ? tex : tex + '^{\\mathsf T}');
      out.parts = [].concat(...E).map((q) => (k.g ? gk(q) : vk(q)));
      if (!k.g) {
        out.kind = X.kind[T];
        out.what = PAR[T] && T !== 'B' && T !== 'C' ? X.what.par(E.length, E[0].length) : X.what.vec();
        out.step = M.BY[E[0][0]].fw;
        if (PAR[T] && n > 0) {
          const o = (q) => NM(q);
          out.from.push(me + ' = ' + o(at(T, n - 1)) + ' + \\Bigl(-\\eta' + (s.clip > 0 ? '\\,' + o(at('kc', n - 1)) : '') + '\\,' + o('g.' + at(T, n - 1)) + '\\Bigr)');
          out.concepts.push('gdstep');
        } else if (T === 'Z') out.from.push(me + ' = ' + N.UM(n) + N.xV(t) + ' + ' + N.WM(n) + N.hV(t - 1, n) + ' + ' + N.bV(n));
        else if (T === 'H' && t > 0) out.from.push(me + ' = \\varphi(' + N.zV(t, n) + ')');
        else if (T === 'O' || (T === 'Yh' && M.lin)) out.from.push(me + ' = ' + N.VM(n) + N.hV(t, n) + ' + ' + N.cV(n));
        else if (T === 'Yh') out.from.push(me + ' = ' + (s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}') + '(' + N.oV(t, n) + ')');
        else out.notes.push(X.init);
        out.used = { X: ['Z.' + t], Z: ['H.' + t], H: ['Z.' + (t + 1), M.lin ? 'Yh.' + t : 'O.' + t], O: ['Yh.' + t], Yh: ['L'], Y: ['L'], U: J(d.T).map((q) => 'Z.' + q), W: J(d.T).map((q) => 'Z.' + q), B: J(d.T).map((q) => 'Z.' + q), V: d.outs.map((q) => (M.lin ? 'Yh.' : 'O.') + q), C: d.outs.map((q) => (M.lin ? 'Yh.' : 'O.') + q) }[T].map(vk);
        out.concepts.push(...({ U: ['matrix', 'sharedw'], W: ['matrix', 'sharedw', 'rstate'], B: ['vector', 'sharedw'], V: ['matrix'], C: ['vector'], X: ['vector'], Z: ['rcell', 'matvec'], H: ['rstate'], O: ['matvec'], Yh: s.out === 'softmax' ? ['softmax'] : ['vector'], Y: ['vector'] }[T]));
      } else {
        out.kind = T === 'Z' ? X.kind.dz : T === 'O' || (M.lin && T === 'Yh') ? X.kind.dO : X.kind.g;
        out.step = M.BY[E[0][0]].bar;
        const os = M.lin ? 'Yh.' : 'O.';
        const dz = (q) => NM(gk('Z.' + q));
        const dO = (q) => NM(gk(os + q));
        if (T === 'Z') {
          out.what = X.what.gz(t);
          out.from.push(me + ' = ' + NM(gk('H.' + t)) + "\\odot \\varphi'(" + N.zV(t, n) + ')');
          out.concepts.push('delta', 'hadamard', 'bptt');
        } else if (T === 'O' || (M.lin && T === 'Yh')) {
          out.what = X.what.go();
          if (s.out !== 'sig' || s.loss === 'bce') out.from.push(me + ' = ' + N.yhV(t, n) + ' - ' + N.yV(t));
          out.concepts.push('delta');
        } else if (T === 'H') {
          if (t === 0) out.from.push(me + ' = ' + TT(N.WM(n), one(d.nH, d.nH)) + dz(1));
          else {
            const ts = [];
            if (d.outs.includes(t)) ts.push(TT(N.VM(n), one(d.nO, d.nH)) + dO(t));
            if (t < d.T) ts.push(TT(N.WM(n), one(d.nH, d.nH)) + dz(t + 1));
            out.from.push(me + ' = ' + ts.join(' + '));
          }
          out.what = t ? X.what.gh(t, d.outs.includes(t) && t < d.T, t === d.T) : X.what.gd();
          out.concepts.push('bptt', 'transpose');
        } else if (T === 'X') {
          out.what = X.what.gd();
          out.from.push(me + ' = ' + TT(N.UM(n), one(d.nH, d.nI)) + dz(t));
          out.concepts.push('transpose');
        } else if (PAR[T]) {
          const cell = T !== 'V' && T !== 'C';
          out.what = X.what.gp(cell);
          const ts = cell ? J(d.T) : d.outs;
          const rt = { U: (q) => TT(N.xV(q), d.nI === 1), W: (q) => TT(N.hV(q - 1, n), d.nH === 1), V: (q) => TT(N.hV(q, n), d.nH === 1), B: () => '', C: () => '' }[T];
          out.from.push(me + ' = ' + ts.map((q) => (cell ? dz(q) : dO(q)) + rt(q)).join(' + '));
          out.used.push(at(T, n + 1));
          out.concepts.push('gradient', 'outer');
          if (cell) out.concepts.push('sharedw', 'bptt');
        } else out.what = X.what.gd();
      }
      return done(out, p, U);
    }

    // ----- числа задачи и обрезка
    if (T === 'eta' || T === 'tau') {
      out.kind = X.kind[T];
      out.what = X.what[T]();
      out.value = nt(T === 'eta' ? s.eta : s.clip, 10);
      out.notes.push(X.init);
      out.used = T === 'eta' ? ['w.1.1@1', 'u.1.1@1', 'v.1.1@1'] : ['kc@0'];
      out.concepts.push(T === 'eta' ? 'gdstep' : 'clipping');
      return done(out, p, U);
    }
    if (T === 'gn' || T === 'kc') {
      const bw = M.run.bw;
      const ps = M.nodes.filter((x) => x.kind === 'param');
      out.kind = X.kind[T];
      out.what = X.what[T]();
      out.step = 'cl_' + n;
      out.concepts.push('norm', 'clipping');
      if (T === 'gn') {
        out.value = nt(bw.norm);
        out.from.push(me + ' = \\sqrt{' + ps.map((x) => pn(M.bar[x.id]) + '^{2}').join(' + ') + '} = ' + nt(bw.norm));
        out.parts = ps.map((x) => gk(x.id));
        out.used.push(at('kc', n));
      } else {
        out.value = nt(bw.kap);
        out.from.push(me + ' = \\min\\Bigl(1,\\ \\frac{\\tau}{' + NM(at('gn', n)) + '}\\Bigr)', '= \\min\\Bigl(1,\\ \\frac{' + nt(s.clip) + '}{' + nt(bw.norm) + '}\\Bigr) = ' + nt(bw.kap));
        out.parts = ['tau@0', at('gn', n)];
        out.used = ps.map((x) => at(x.id, n + 1));
      }
      return done(out, p, U);
    }

    const nd = M.BY[id];
    const role = nd.role;
    if (!k.g) {
      const v = M.g[id];
      out.value = nt(v, nd.kind === 'param' ? 6 : role === 'L' || role === 'Lt' ? 5 : 4);
      out.kind = X.kind[role];
      out.step = nd.fw;
      out.what = { x: () => X.what.x(t), h0: () => X.what.h0(), y: () => X.what.y(t, d.all), u: () => X.what.u(nd.i, nd.j), w: () => X.what.w(nd.i, nd.j), v: () => X.what.v(nd.i, nd.j), b: () => X.what.b(), c: () => X.what.c(), z: () => X.what.z(t), h: () => X.what.h(t, d.T, d.outs.includes(t)), o: () => X.what.o(), yh: () => X.what.yh(t, d.all), Lt: () => X.what.Lt(t), L: () => X.what.L(d.all) }[role]();
      if (nd.kind === 'param' && n > 0) {
        const P0 = modelOf(p, n - 1);
        const kap = P0.run.bw.kap;
        const cl = s.clip > 0;
        out.from.push(me + ' = ' + NM(at(id, n - 1)) + ' + \\Bigl(-\\eta' + (cl ? '\\,' + NM(at('kc', n - 1)) : '') + '\\,' + NM('g.' + at(id, n - 1)) + '\\Bigr)');
        out.from.push('= ' + nt(P0.g[id], 6) + ' + (-' + nt(s.eta, 6) + (cl ? '\\cdot ' + nt(kap, 6) : '') + '\\cdot ' + pn(P0.bar[id], 6) + ') = ' + nt(v, 6));
        out.parts = [at(id, n - 1), 'eta@0'].concat(cl ? [at('kc', n - 1)] : [], ['g.' + at(id, n - 1)]);
        out.concepts.push('gdstep');
      } else if (!nd.in) out.notes.push(X.init);
      else if (nd.pairs) {
        out.from.push(me + ' = ' + nd.pairs.map(([w, a]) => M.BY[w].tex + '\\,' + M.BY[a].tex).join(' + ') + ' + ' + M.BY[nd.bias].tex);
        out.from.push('= ' + nd.pairs.map(([w, a]) => pn(M.g[w]) + '\\cdot ' + pn(M.g[a])).join(' + ') + ' + ' + pn(M.g[nd.bias]) + ' = ' + nt(v));
      } else if (role === 'h' || (role === 'yh' && s.out === 'sig')) {
        const z = nd.in[0];
        const f = role === 'yh' ? 'sig' : s.act;
        const F = (a) => A.ATEX[f](a);
        out.from.push(me + ' = ' + F(M.BY[z].tex), '= ' + F(nt(M.g[z])) + ' = ' + nt(v));
      } else if (role === 'yh') {
        const e = (f) => R`\frac{e^{${f(nd.in[nd.i - 1])}}}{${nd.in.map((q) => 'e^{' + f(q) + '}').join(' + ')}}`;
        out.from.push(me + ' = ' + e((q) => M.BY[q].tex), '= ' + e((q) => nt(M.g[q])) + ' = ' + nt(v));
      } else if (nd.yh) {
        const pair = nd.yh.map((h, q) => [h, nd.y[q]]);
        const form = (g) => {
          if (s.loss === 'bce') return '-\\bigl(' + pair.map(([h, y]) => g(y) + '\\ln ' + g(h) + ' + (1 - ' + g(y) + ')\\ln(1 - ' + g(h) + ')').join(' + ') + '\\bigr)';
          if (s.loss === 'ce') return '-\\bigl(' + pair.map(([h, y]) => g(y) + '\\ln ' + g(h)).join(' + ') + '\\bigr)';
          const q = pair.map(([h, y]) => '(' + g(h) + ' - ' + g(y, 1) + ')^{2}').join(' + ');
          return pair.length > 1 ? '\\tfrac12\\bigl(' + q + '\\bigr)' : '\\tfrac12' + q;
        };
        out.from.push(me + ' = ' + form((q) => M.BY[q].tex), '= ' + form((q, par) => (par ? pn : nt)(M.g[q])) + ' = ' + nt(v, 5));
      } else out.from.push(me + ' = ' + nd.in.map((q) => M.BY[q].tex).join(' + '), '= ' + nd.in.map((q) => nt(M.g[q], 5)).join(' + ') + ' = ' + nt(v, 5));
      if (nd.in) out.parts = nd.in.map(vk);
      out.used = (M.uses[id] || []).map(vk);
      if (nd.kind === 'param') out.used.push(gk(id), at(id, n + 1));
      out.concepts.push(...({ x: ['vector'], h0: ['rstate'], y: [s.loss], u: ['sharedw', 'affine'], w: ['sharedw', 'rstate', 'affine'], b: ['sharedw', 'affine'], v: ['affine'], c: ['affine'], z: ['rcell', 'dot'], h: ['rstate', 'act', s.act === 'sig' ? 'sigmoid' : s.act], o: ['dot', 'affine'], yh: [M.lin ? 'affine' : s.out === 'sig' ? 'sigmoid' : 'softmax'], Lt: [s.loss], L: d.all ? ['sum'] : [s.loss] }[role]));
      return done(out, p, U);
    }

    // ----- градиенты: сумма по стрелкам, которые выходят из величины
    if (role === 'L') return null;
    const g = M.bar[id];
    const cs = M.uses[id] || [];
    out.value = nt(g);
    out.step = nd.bar;
    const dO = role === 'o' || (role === 'yh' && M.lin);
    out.kind = role === 'z' ? X.kind.dz : dO ? X.kind.dO : X.kind.g;
    out.what = role === 'z' ? X.what.gz(t) : dO ? X.what.go() : role === 'h' ? X.what.gh(t, d.outs.includes(t) && t < d.T, t === d.T) : nd.kind === 'param' ? X.what.gp(['u', 'w', 'b'].includes(role)) : X.what.gd();
    const up = (c) => (c === 'L' ? null : NM(gk(c)));
    const simple = dO && (s.out !== 'sig' || s.loss === 'bce') && !(M.lin && s.loss !== 'mse');
    if (simple) {
      const h = 'yh.' + t + '.' + nd.i;
      const y = 'y.' + t + '.' + nd.i;
      out.from.push(me + ' = ' + M.BY[h].tex + ' - ' + M.BY[y].tex, '= ' + nt(M.g[h]) + ' - ' + pn(M.g[y]) + ' = ' + nt(g));
      out.parts = [vk(h), vk(y)];
      if (s.out !== 'id') out.notes.push(X.simple);
    } else {
      out.from.push(me + ' = ' + cs.map((c) => [up(c), M.BY[c].dtex[id] === '1' && up(c) ? null : factor(M.BY[c].dtex[id])].filter(Boolean).join('\\cdot ')).join(' + '));
      out.from.push('= ' + cs.map((c) => (up(c) ? pn(M.bar[c]) + '\\cdot ' : '') + pn(M.BY[c].d[id](M.g))).join(' + ') + ' = ' + nt(g));
      cs.forEach((c) => {
        if (c !== 'L') out.parts.push(gk(c));
        (M.BY[c].pairs || []).forEach(([w, a]) => { if (w === id) out.parts.push(vk(a)); else if (a === id) out.parts.push(vk(w)); });
        if (!M.BY[c].pairs) out.parts.push(vk(c));
      });
      if (role === 'z' && s.act === 'relu' && M.g[id] <= 0) out.notes.push(X.relu0);
    }
    if (nd.kind === 'param') out.used.push(at(id, n + 1));
    else (nd.in || []).forEach((q) => out.used.push(gk(q)));
    out.concepts.push(...({ z: ['delta', 'chain', 'bptt'], o: ['delta', 'chain'], yh: M.lin ? ['delta', 'chain'] : ['partial', s.loss], h: ['paths', 'bptt', 'vanish'], h0: ['bptt', 'vanish'], u: ['gradient', 'sharedw', 'bptt'], w: ['gradient', 'sharedw', 'bptt'], b: ['gradient', 'sharedw'], v: ['gradient', 'chain'], c: ['gradient', 'chain'], x: ['paths', 'chain'], y: ['partial'], Lt: ['sum'] }[role]));
    return done(out, p, U);
  }
  /** Убрать повторы и ссылки на то, чего нет (следующий шаг обучения, шаг времени за концом, целое из одного числа). */
  function done(out, p, U) {
    const d = dims(p.rnn);
    const has = new Set(modelOf(p, 0).ids);
    const lin = p.rnn.out === 'id';
    const ok = (key) => {
      const k = parse(key);
      if (k.n > (k.g || k.T === 'gn' || k.T === 'kc' ? U - 1 : U)) return null;
      if (VEC[k.T] || PAR[k.T]) {
        if (k.T === 'O' && lin) return null;
        const E = elems(d, k.id);
        if (!E.every((r) => r.every((q) => has.has(q)))) return null;
        // вектор из одного числа — то же число
        return E.length * E[0].length === 1 ? (k.g ? 'g.' : '') + at(E[0][0], k.n) : key;
      }
      if (['eta', 'gn', 'kc', 'tau'].includes(k.T)) return key;
      return has.has(k.id) && !(k.g && k.id === 'L') ? key : null;
    };
    out.parts = [...new Set(out.parts.map(ok))].filter((q) => q && q !== out.key);
    out.used = [...new Set(out.used.map(ok))].filter((q) => q && q !== out.key);
    out.concepts = [...new Set(out.concepts)];
    return out;
  }
  const kindOf = (key, lang) => {
    const k = parse(key);
    const X = pick(TX, lang).kind;
    if (!k) return key;
    if (k.g) return k.T === 'z' || k.T === 'Z' ? X.dz : k.T === 'o' || k.T === 'O' ? X.dO : X.g;
    return X[k.T === 'h' && k.t === 0 ? 'h0' : k.T] || key;
  };

  const ADAPT = { mark, ctxOf, info, nameTex, kindOf };
  if (MC.nnSym) MC.nnSym.ADAPT.rnn = ADAPT;
  if (MC.nnWbw) {
    MC.nnWbw.ADAPT.rnn = {
      model,
      text: (lang) => {
        const X = pick(TX, lang);
        return { hint: X.wbw.hint, xNote: X.wbw.xNote, fin: X.wbw.fin, grpName: (gk) => (/^t\d/.test(gk) ? X.grp.t(+gk.slice(1)) : X.grp[gk]) };
      },
    };
  }
  MC.rnnQ = { model, modelOf, stages, layout, parse, elems, nameTex, plainTex, mark, ctxOf, info, updOf, TX, ADAPT };
})(typeof window !== 'undefined' ? window : globalThis);
