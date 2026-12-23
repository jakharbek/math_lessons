/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: «Полная расшифровка» шага обучения LSTM и GRU — MC.nnArch.lstm.sheet, MC.nnArch.gru.sheet.
 *
 *   sheet(p, lang, n, K) → {t: n, blocks: [{key: A…E, title, graph, items: [{title, steps, lines, hl}]}]} — формат общего
 *   листа trainers/neural-net/sheet.js. A — прямой проход по времени, B — потери, C — обратный проход во времени и сборка
 *   градиентов по вентилям, D — обновление, E — проверка. Числа — только из графа движка (gated.js).
 *
 *   Кирпичи для карточек величин и разбора (gquant.js, gwalk.js) — в MC.gated:
 *   vecOf(M, роль, t) — вектор величин {ids, tex(n), g(n)}; parOf(M, ключ) — параметр целиком (строки id);
 *   gradVec(M, W, роль, t) — формула градиента вектора: слагаемые [TeX, числа];
 *   writer(M, lang, K) — запись чисел: num — формула величины с числами, grad — формула градиента с числами, more, gradMore —
 *   выкладки по действиям, mat, col, mul, outer, had.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const G = MC.gated;
  const R = String.raw;
  const { CELL, runOf, gradTerms, fit, tight, tr3, L3, GATE, GEN_RU } = G;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);

  /** Приставка id величины роли r: сумма вентиля 'a.f' → af, вентиль 'g.f' → f, остальное — сама роль. */
  const pre = (r) => (r[1] === '.' ? (r[0] === 'a' ? 'a' + r[2] : r[2]) : r);
  /** Вектор величин одной роли в момент t: роли x, h, c, m, k, s, yh, y, 'a.f', 'g.f'. */
  function vecOf(M, r0, t) {
    const r = r0 === 's' && M.lin ? 'yh' : r0;
    const len = r === 'x' ? M.dm.nI : ['s', 'yh', 'y'].includes(r) ? M.dm.nO : M.dm.nH;
    const ids = J(len).map((i) => pre(r) + '.' + t + '.' + i);
    if (!M.BY[ids[0]]) return null;
    return {
      r, t, ids, key: 'V_' + r.replace('.', '') + '.' + t,
      tex: (n) => M.N.vec(r, t, n),
      /** Градиент: у сумм вентилей — δ, у выхода — δ^y. */
      g: (n) => (r[0] === 'a' && r[1] === '.' ? M.N.vec('d.' + r[2], t, n) : r === 's' || (M.lin && r === 'yh') ? M.N.vec('dy', t, n) : M.N.dL(M.N.vec(r, t, 0), n)),
    };
  }
  /** Параметр целиком: id по строкам (сдвиг — столбец). */
  const parOf = (M, key) => M.net[key].map((row, i) => (Array.isArray(row) ? row.map((_, j) => key + '.' + (i + 1) + '.' + (j + 1)) : [key + '.' + (i + 1)]));

  /** Запись чисел графа M. */
  function writer(M, lang, K) {
    const { g, bar, BY, s } = M;
    const dg = (x, dd) => (x && Math.abs(x) < 0.01 ? Math.max(dd, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : dd);
    const nt = (x, dd = 4) => K.ntex(x, lang, dg(x, dd));
    const pn = (x, dd = 4) => K.pn(x, lang, dg(x, dd));
    const XP = MC.nnBase && MC.nnBase.steps ? MC.nnBase.steps(nt, pn, lang) : null;
    /** Матрица чисел; 1×1 — число (par — в скобках, если отрицательное). */
    const mat = (rows, dd = 4, par = false) => (rows.length === 1 && rows[0].length === 1 ? (par ? pn : nt)(rows[0][0], dd) : '\\begin{bmatrix}' + rows.map((r) => r.map((v) => nt(v, dd)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}');
    const col = (v, dd = 4, par = false) => mat(v.map((q) => [q]), dd, par);
    const vals = (ids, src = g) => ids.map((q) => (Array.isArray(q) ? vals(q, src) : src[q]));
    const T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
    const one = (A) => A.length === 1 && A[0].length === 1;
    /** Матрица на столбец; между числами и у числа с матрицей — точка. */
    const mul = (A, v, dd) => mat(A, dd, true) + (one(A) || v.length === 1 ? '\\cdot ' : '') + col(v, dd, true);
    const outer = (a, b, dd) => col(a, dd, true) + (a.length === 1 || b.length === 1 ? '\\cdot ' : '') + mat([b], dd, true);
    /** Поэлементное произведение столбцов. */
    const had = (...vs) => vs.map((v) => col(v, 4, true)).join(M.dm.nH > 1 ? ' \\odot ' : '\\cdot ');
    const plus = (v, dd) => v.map((q, k) => (k ? pn(q, dd) : nt(q, dd))).join(' + ');
    const inv = (v) => '(1 - ' + nt(v) + ')';
    const th = (id) => Math.tanh(g[id]);

    /** Формула величины с подставленными числами. */
    const num = (id) => {
      const x = BY[id];
      if (x.pairs) return x.pairs.map(([w, a]) => pn(g[w]) + '\\cdot ' + pn(g[a])).concat(pn(g[x.bias])).join(' + ');
      if (x.prs) return x.prs.map(([a, b, i]) => (i ? inv(g[a]) : pn(g[a])) + '\\cdot ' + pn(g[b])).join(' + ');
      if (x.role === 'h') return pn(g[x.in[0]]) + '\\cdot \\tanh(' + nt(g[x.in[1]]) + ')';
      if (x.act === 'sig') return '\\sigma(' + nt(g[x.in[0]]) + ')';
      if (x.act === 'tanh') return '\\tanh(' + nt(g[x.in[0]]) + ')';
      if (x.act === 'softmax') return '\\frac{e^{' + nt(g[x.in[x.i - 1]]) + '}}{' + x.in.map((q) => 'e^{' + nt(g[q]) + '}').join(' + ') + '}';
      if (x.yh) {
        if (s.loss === 'mse') {
          const q = x.yh.map((h, k) => '(' + nt(g[h]) + ' - ' + pn(g[x.y[k]]) + ')^{2}').join(' + ');
          return x.yh.length > 1 ? R`\tfrac12\bigl(` + q + R`\bigr)` : R`\tfrac12\cdot ` + q;
        }
        if (s.loss === 'ce') return '-\\ln ' + nt(g[x.yh[x.y.findIndex((q) => g[q] === 1)]]);
        return R`-\bigl(` + x.yh.map((h, k) => pn(g[x.y[k]]) + '\\cdot \\ln(' + nt(g[h]) + ') + (1 - ' + nt(g[x.y[k]]) + ')\\cdot \\ln(1 - ' + nt(g[h]) + ')').join(' + ') + R`\bigr)`;
      }
      return plus(x.in.map((q) => g[q]), 5);
    };
    /** Выкладки величины по действиям. */
    const more = (id) => {
      if (!XP) return [];
      const x = BY[id];
      const v = g[id];
      if (x.pairs) return XP.dot(x.pairs.map(([w]) => g[w]), x.pairs.map(([, a]) => g[a]), g[x.bias], null);
      if (x.prs) {
        const q = x.prs.map(([a, b, i]) => [i ? 1 - g[a] : g[a], g[b], i, a]);
        const l = [].concat(...q.map(([a, b, i, z]) => (i ? [{ tex: '1 - ' + BY[z].tex + ' = 1 - ' + nt(g[z]) + ' = ' + nt(a) }] : []).concat([XP.prod(a, b)])));
        return l.concat(q.length > 1 ? [XP.sumLine(q.map(([a, b]) => a * b), v)] : []);
      }
      if (x.role === 'h') {
        const c = x.in[1];
        return [{ tex: '\\tanh(' + nt(g[c]) + ') = ' + nt(th(c)), c: ['tanh'], more: XP.act('tanh', g[c], th(c)) }, XP.prod(g[x.in[0]], th(c))];
      }
      if (x.act === 'softmax') return XP.softmax(x.in.map((q) => g[q]), x.i - 1);
      if (x.act) return XP.act(x.act, g[x.in[0]], v);
      if (x.yh && s.loss === 'mse') return x.yh.map((h, k) => ({ tex: '\\tfrac12\\cdot (' + nt(g[h]) + ' - ' + pn(g[x.y[k]]) + ')^{2} = ' + nt((g[h] - g[x.y[k]]) ** 2 / 2, 5), c: ['mse'], more: XP.mse(g[h], g[x.y[k]], 5) }));
      if (x.yh) return [];
      return [XP.sumLine(x.in.map((q) => g[q]), v, 5)];
    };

    /** Местная производная ∂c/∂id числами; составная — выражением. */
    const dNum = (c, id) => {
      const x = BY[c];
      if (x.act === 'sig') return nt(g[c]) + '\\cdot ' + inv(g[c]);
      if (x.act === 'tanh') return '(1 - ' + K.sqTex(pn(g[c])) + ')';
      if (x.prs) {
        const q = [];
        x.prs.forEach(([a, b, i]) => {
          if (a === id) q.push(i ? { neg: true, v: g[b] } : { v: g[b] });
          if (b === id) q.push(i ? { t: inv(g[a]) } : { v: g[a] });
        });
        if (q.length === 1) return q[0].t || (q[0].neg ? '(' + nt(-q[0].v) + ')' : pn(q[0].v));
        const [a, b] = q[0].neg ? [q[1], q[0]] : q;
        return '(' + nt(a.v) + (b.neg ? ' - ' : ' + ') + pn(b.v) + ')';
      }
      if (x.role === 'h' && x.in[1] === id) return pn(g[x.in[0]]) + '\\cdot (1 - ' + K.sqTex(pn(th(id))) + ')';
      if (x.role === 'h') return pn(th(x.in[1]));
      return pn(x.d[id](g));
    };
    const isOne = (q, id) => BY[q.c].dsrc[id] === '1';
    const terms = (id) => gradTerms(M, id).map((q) => Object.assign(q, { d: BY[q.c].d[id](g) }));
    /** Градиент: сумма по стрелкам, числами. */
    const grad = (id) => terms(id).map((q) => pn(bar[q.c]) + (isOne(q, id) ? '' : '\\cdot ' + dNum(q.c, id))).join(' + ');
    const gradF = (id) => terms(id).map((q) => q.tex).join(' + ');
    const gradMore = (id) => {
      if (!XP) return [];
      const l = terms(id);
      const out = [].concat(...l.map((q) => {
        if (isOne(q, id)) return [{ tex: q.tex + ' = ' + nt(q.v) }];
        const w = dNum(q.c, id);
        const plain = w === pn(q.d);
        const dt = BY[q.c].dtex[id];
        return (plain ? [] : [{ tex: dt + ' = ' + w.replace(/^\((.*)\)$/, (m, a) => (/^[^()]*(\([^()]*\)[^()]*)*$/.test(a) ? a : m)) + ' = ' + nt(q.d), c: BY[q.c].act ? ['dact', BY[q.c].act === 'sig' ? 'sigmoid' : 'tanh'] : [] }]).concat([XP.prod(bar[q.c], q.d, q.tex)]);
      }));
      if (l.length > 1) out.push(XP.sumLine(l.map((q) => q.v), bar[id]));
      return out;
    };
    return { nt, pn, XP, mat, col, vals, T, mul, outer, had, num, more, grad, gradF, gradMore, dNum, terms, plus, dN: (id) => M.gName(id)[1] };
  }

  const odOf = (M) => (M.dm.nH > 1 ? ' \\odot ' : '\\,');
  /** Транспонирование: у числа его нет, у буквы с верхним индексом — скобки. */
  const TT = (tex, one) => (one ? tex : (/\^/.test(tex) ? '(' + tex + ')' : tex) + '^{\\mathsf T}');
  /** Формула градиента вектора величин роли r в момент t: слагаемые [TeX, числа] по всем стрелкам. */
  function gradVec(M, W, r, t) {
    const { N, C, dm: d, t: n } = M;
    const od = odOf(M);
    const V = (q, u) => vecOf(M, q, u);
    const val = (q, u) => W.vals(V(q, u).ids);
    const gv = (q, u) => W.vals(V(q, u).ids, M.bar);
    const P = (key) => W.vals(parOf(M, key));
    const by = (up, tex, v) => [[V(up, t).g(n) + od + tex, W.had(gv(up, t), v)]];
    if (r === 's' || (r === 'yh' && M.lin)) return [[V('yh', t).tex(n) + ' - ' + V('y', t).tex(0), W.col(val('yh', t)) + ' - ' + W.col(val('y', t), 4, true)]];
    if (r[1] === '.' && r[0] === 'a') {
      if (r[2] === C.cand) {
        const k = V('k', t).tex(n);
        return by('k', '\\bigl(1 - ' + (d.nH > 1 || /\^/.test(k) ? '(' + k + ')' : k) + '^{2}\\bigr)', val('k', t).map((u) => 1 - u * u));
      }
      const g = V('g.' + r[2], t).tex(n);
      return by('g.' + r[2], g + od + '(1 - ' + g + ')', val('g.' + r[2], t).map((u) => u * (1 - u)));
    }
    if (r === 'h' && t > 0) {
      const l = [];
      if (d.outs.includes(t)) l.push([TT(N.M('V', n), d.nO * d.nH === 1) + '\\,' + V('s', t).g(n), W.mul(W.T(P('V')), gv('s', t))]);
      if (t < d.T) {
        C.gates.filter((g) => C.fw[g] === 'g').forEach((g) => l.push([TT(N.M('W' + g, n), d.nH === 1) + '\\,' + V('a.' + g, t + 1).g(n), W.mul(W.T(P('W' + g)), gv('a.' + g, t + 1))]));
        if (!C.mem) {
          l.push([V('m', t + 1).g(n) + od + V('g.r', t + 1).tex(n), W.had(gv('m', t + 1), val('g.r', t + 1))]);
          l.push([V('h', t + 1).g(n) + od + '(1 - ' + V('g.z', t + 1).tex(n) + ')', W.had(gv('h', t + 1), val('g.z', t + 1).map((q) => 1 - q))]);
        }
      }
      return l;
    }
    if (r === 'c' && t > 0) {
      const l = [[V('h', t).g(n) + od + V('g.o', t).tex(n) + od + R`\bigl(1 - \tanh^{2}(` + V('c', t).tex(n) + R`)\bigr)`, W.had(gv('h', t), val('g.o', t), val('c', t).map((q) => 1 - Math.tanh(q) ** 2))]];
      if (t < d.T) l.push([V('c', t + 1).g(n) + od + V('g.f', t + 1).tex(n), W.had(gv('c', t + 1), val('g.f', t + 1))]);
      return l;
    }
    const X = (q, u) => [V(q, u).tex(n), val(q, u)];
    if (C.mem) {
      if (r === 'g.f') return by('c', ...X('c', t - 1));
      if (r === 'g.i') return by('c', ...X('k', t));
      if (r === 'g.o') return by('h', '\\tanh(' + V('c', t).tex(n) + ')', val('c', t).map(Math.tanh));
      if (r === 'k') return by('c', ...X('g.i', t));
    } else {
      if (r === 'k') return by('h', ...X('g.z', t));
      if (r === 'm') return [[TT(N.M('Wh', n), d.nH === 1) + '\\,' + V('a.h', t).g(n), W.mul(W.T(P('Wh')), gv('a.h', t))]];
      if (r === 'g.r') return by('m', ...X('h', t - 1));
      if (r === 'g.z') return by('h', '(' + V('k', t).tex(n) + ' - ' + V('h', t - 1).tex(n) + ')', val('k', t).map((q, i) => q - val('h', t - 1)[i]));
    }
    return null;
  }

  /* =================================================================================
   * Лист
   * ================================================================================= */
  const SH = tr3({
    A: ['Прямой проход: слева направо по последовательности', 'Forward pass: left to right along the sequence', 'To‘g‘ri o‘tish: ketma-ketlik bo‘ylab chapdan o‘ngga'],
    B: ['Ошибка: прямой проход закончен', 'Error: the forward pass is over', 'Xatolik: to‘g‘ri o‘tish tugadi'],
    C: ['Обратный проход во времени: справа налево', 'Backward pass through time: right to left', 'Vaqt bo‘ylab teskari o‘tish: o‘ngdan chapga'],
    D: [(e) => 'Обновление: все параметры сразу, $\\eta = ' + e + '$', (e) => 'Update: all parameters at once, $\\eta = ' + e + '$', (e) => 'Yangilash: barcha parametrlar birdaniga, $\\eta = ' + e + '$'],
    E: ['Проверка: новые параметры на той же последовательности', 'Check: the new parameters on the same sequence', 'Tekshiruv: o‘sha ketma-ketlikda yangi parametrlar'],
    seq: ['Последовательность и начальное состояние', 'The sequence and the initial state', 'Ketma-ketlik va boshlang‘ich holat'],
    par: ['Параметры: у каждого вентиля и у кандидата — свои', 'The parameters: every gate and the candidate have their own', 'Parametrlar: har bir ventil va nomzodning o‘ziniki'],
    shared: ['На всех шагах времени стоят одни и те же веса: меняются только вход и память.', 'The same weights stand at every time step: only the input and the memory change.', 'Barcha vaqt qadamlarida vaznlar bir xil: faqat kirish va xotira o‘zgaradi.'],
    gates: [(t) => 'Момент $t = ' + t + '$: ', (t) => 'Time $t = ' + t + '$: ', (t) => '$t = ' + t + '$ vaqt: '],
    mem: ['память — часть старого остаётся, часть нового записывается', 'the memory — part of the old stays, part of the new is written', 'xotira — eskisining bir qismi qoladi, yangisining bir qismi yoziladi'],
    state: ['состояние — та часть памяти, которую видно снаружи', 'the state — the part of the memory seen from outside', 'holat — xotiraning tashqaridan ko‘rinadigan qismi'],
    mix: ['новое состояние — смесь старого и кандидата', 'the new state — a mix of the old one and the candidate', 'yangi holat — eski holat va nomzod aralashmasi'],
    reset: ['приглушённое прошлое и кандидат', 'the damped past and the candidate', 'susaytirilgan o‘tmish va nomzod'],
    h0: [R`Прошлого ещё нет: $\mathbf h_0$ — из условия.`, R`There is no past yet: $\mathbf h_0$ is from the problem.`, R`Hali o‘tmish yo‘q: $\mathbf h_0$ — shartdan.`],
    out: [(t, all) => 'Ответ сети' + (all ? ', $t = ' + t + '$' : ' после последнего шага'), (t, all) => 'The network’s answer' + (all ? ', $t = ' + t + '$' : ' after the last step'), (t, all) => 'Tarmoq javobi' + (all ? ', $t = ' + t + '$' : ' — oxirgi qadamdan keyin')],
    err: [(t, all) => 'Ошибка' + (all ? ', $t = ' + t + '$' : ''), (t, all) => 'The error' + (all ? ', $t = ' + t + '$' : ''), (t, all) => 'Xatolik' + (all ? ', $t = ' + t + '$' : '')],
    loss: ['Потери всей последовательности', 'The loss of the whole sequence', 'Butun ketma-ketlik yo‘qotishi'],
    dout: [R`Ошибка выхода $\boldsymbol\delta^{y} = \frac{\partial L}{\partial \mathbf s}$`, R`The output error $\boldsymbol\delta^{y} = \frac{\partial L}{\partial \mathbf s}$`, R`Chiqish xatosi $\boldsymbol\delta^{y} = \frac{\partial L}{\partial \mathbf s}$`],
    doutLin: [R`Ошибка выхода $\boldsymbol\delta^{y} = \frac{\partial L}{\partial \hat{\mathbf y}}$`, R`The output error $\boldsymbol\delta^{y} = \frac{\partial L}{\partial \hat{\mathbf y}}$`, R`Chiqish xatosi $\boldsymbol\delta^{y} = \frac{\partial L}{\partial \hat{\mathbf y}}$`],
    why: [
      { mse: R`Линейный выход и квадратичные потери: остаётся $\hat{\mathbf y} - \mathbf y$.`, bce: R`Сигмоида и бинарная перекрёстная энтропия: $\sigma'(\mathbf s)$ сокращается, остаётся $\hat{\mathbf y} - \mathbf y$.`, ce: R`Softmax и перекрёстная энтропия: остаётся $\hat{\mathbf y} - \mathbf y$.` },
      { mse: R`Linear output and squared loss: what remains is $\hat{\mathbf y} - \mathbf y$.`, bce: R`Sigmoid and binary cross-entropy: $\sigma'(\mathbf s)$ cancels, what remains is $\hat{\mathbf y} - \mathbf y$.`, ce: R`Softmax and cross-entropy: what remains is $\hat{\mathbf y} - \mathbf y$.` },
      { mse: R`Chiziqli chiqish va kvadratik yo‘qotish: $\hat{\mathbf y} - \mathbf y$ qoladi.`, bce: R`Sigmoida va binar kross-entropiya: $\sigma'(\mathbf s)$ qisqaradi, $\hat{\mathbf y} - \mathbf y$ qoladi.`, ce: R`Softmax va kross-entropiya: $\hat{\mathbf y} - \mathbf y$ qoladi.` },
    ],
    gv: ['Градиенты выходного слоя', 'Gradients of the output layer', 'Chiqish qatlami gradiyentlari'],
    back: [(t) => 'Назад во времени, $t = ' + t + '$: ', (t) => 'Back in time, $t = ' + t + '$: ', (t) => 'Vaqt bo‘ylab orqaga, $t = ' + t + '$: '],
    bh: ['градиент состояния', 'the gradient of the state', 'holat gradiyenti'], bc: ['градиенты состояния и памяти', 'the gradients of the state and of the memory', 'holat va xotira gradiyentlari'],
    be: ['ошибки вентилей и кандидата', 'the errors of the gates and of the candidate', 'ventillar va nomzod xatolari'],
    last: ['Последний момент: будущего нет, остаётся только путь через ответ.', 'The last moment: there is no future, only the path through the answer remains.', 'Oxirgi vaqt: kelajak yo‘q, faqat javob orqali yo‘l qoladi.'],
    next: ['Вклады всех путей в следующий момент складываются.', 'The contributions of all paths to the next moment add up.', 'Keyingi vaqtga olib boradigan barcha yo‘llar hissalari qo‘shiladi.'],
    road: [
      { lstm: (v) => 'По дороге памяти градиент ушёл на шаг назад, умножившись только на $\\mathbf f$: ' + v + '. Ни весов, ни производной tanh на этом пути нет.', gru: (v) => 'Прямая дорога состояния: градиент шёл сюда с множителем $1 - \\mathbf z$: ' + v + '. Ни весов, ни производной tanh на этом пути нет.' },
      { lstm: (v) => 'Along the memory road the gradient went one step back multiplied only by $\\mathbf f$: ' + v + '. There are no weights and no derivative of tanh on this path.', gru: (v) => 'The direct road of the state: the gradient came here with the factor $1 - \\mathbf z$: ' + v + '. There are no weights and no derivative of tanh on this path.' },
      { lstm: (v) => 'Xotira yo‘li bo‘ylab gradiyent bir qadam orqaga faqat $\\mathbf f$ ga ko‘paytirilib o‘tdi: ' + v + '. Bu yo‘lda vaznlar ham, tanh hosilasi ham yo‘q.', gru: (v) => 'Holatning to‘g‘ri yo‘li: gradiyent bu yerga $1 - \\mathbf z$ ko‘paytuvchi bilan keldi: ' + v + '. Bu yo‘lda vaznlar ham, tanh hosilasi ham yo‘q.' },
    ],
    gg: [(a) => 'Градиенты ' + a + ': сумма по времени', (a) => 'Gradients of ' + a + ': a sum over time', (a) => a + ' gradiyentlari: vaqt bo‘yicha yig‘indi'],
    clip: ['Обрезка градиента по норме', 'Gradient clipping by norm', 'Gradiyentni norma bo‘yicha qirqish'],
    sq: ['Сначала суммы квадратов градиентов по группам, затем корень из их суммы.', 'First the sums of squared gradients by group, then the root of their sum.', 'Avval guruhlar bo‘yicha gradiyentlar kvadratlari yig‘indilari, keyin ular yig‘indisining ildizi.'],
    cut: [R`Норма больше порога: все градиенты умножаются на $\kappa$, направление не меняется.`, R`The norm exceeds the threshold: all gradients are multiplied by $\kappa$, the direction does not change.`, R`Norma chegaradan katta: barcha gradiyentlar $\kappa$ ga ko‘paytiriladi, yo‘nalish o‘zgarmaydi.`],
    noCut: ['Норма не больше порога: градиенты остаются как есть.', 'The norm does not exceed the threshold: the gradients stay as they are.', 'Norma chegaradan katta emas: gradiyentlar o‘z holicha qoladi.'],
    updV: ['Выходной слой', 'The output layer', 'Chiqish qatlami'],
    re: ['Тот же прямой проход с новыми параметрами (без округления)', 'The same forward pass with the new parameters (no rounding)', 'Yangi parametrlar bilan xuddi shu to‘g‘ri o‘tish (yaxlitlashsiz)'],
    cmp: ['Что изменилось', 'What changed', 'Nima o‘zgardi'],
    down: [(k, n) => 'потери уменьшились в $' + k + '$' + (Number.isInteger(n) && !(n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 > 20)) ? ' раз' : ' раза'), (k) => 'the loss became $' + k + '$ times smaller', (k) => 'yo‘qotish $' + k + '$ marta kamaydi'],
    up1: [R`потери выросли: шаг $\eta$ слишком велик`, R`the loss went up: the step $\eta$ is too big`, R`yo‘qotish oshdi: $\eta$ qadam juda katta`],
  });
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

  function sheet(p, lang, n, K) {
    const kind = p.kind;
    const s = p[kind];
    const lg = L3(lang);
    const F = (v) => (typeof v === 'string' ? tight(fit(v, s)) : v);
    const X = SH[lg];
    const C = CELL[kind];
    const gn = (g) => (lg === 'ru' ? GEN_RU[g] : GATE[kind][lg][g][0]);
    const it = runOf(p, n + 1);
    const M = it[n];
    const M2 = it[n + 1];
    const { N, dm: d, BY, bar } = M;
    const W = writer(M, lang, K);
    const { nt, pn, XP } = W;
    const m = (tex, c) => Object.assign({ tex, form: 'm' }, c ? { c } : {});
    const e = (tex, c, more) => Object.assign({ tex, form: 'e' }, c ? { c } : {}, more && more.length ? { more } : {});
    const txt = (tex) => ({ tex: F(tex), form: 'm', text: true });
    const item = (title, steps, lines, hl) => ({ title: F(cap(title)), steps, lines, hl: hl || null });
    const od = odOf(M);
    const cid = { sig: ['gate', 'sigmoid'], tanh: ['tanh'] };

    /** Прямой проход графа Q (номер k); full — с поэлементными строками. */
    const fwItems = (Q, k, full, phase) => {
      const w = Q === M ? W : writer(Q, lang, K);
      const out = [];
      const V = (r, t) => vecOf(Q, r, t);
      const v = (r, t) => w.vals(V(r, t).ids);
      const c = (r, t, par) => w.col(v(r, t), 4, par);
      const el = (ids, con) => (full ? [].concat(...ids.map((id) => [e(Q.BY[id].tex + ' = ' + Q.BY[id].ftex), e('= ' + w.num(id) + ' = ' + w.nt(Q.g[id]), con, w.more(id))])) : []);
      const P = (key) => w.vals(parOf(Q, key));
      const act = (r, t, cand) => m(V(r, t).tex(k) + ' = ' + (cand ? '\\tanh(' : '\\sigma(') + V('a.' + (cand ? C.cand : r[2]), t).tex(k) + ') = ' + c(r, t), cand ? cid.tanh : cid.sig);
      const sum = (g, t, mem, tm) => [
        m(V('a.' + g, t).tex(k) + ' = ' + N.M('U' + g, k) + '\\,' + V('x', t).tex(0) + ' + ' + N.M('W' + g, k) + '\\,' + V(mem, tm).tex(k) + ' + ' + N.M('b' + g, k), ['affine']),
        m('= ' + w.mul(P('U' + g), v('x', t)) + ' + ' + w.mul(P('W' + g), v(mem, tm)) + ' + ' + w.mat(P('b' + g), 4, true) + ' = ' + c('a.' + g, t)),
      ];
      const hl = (stage, t) => ({ phase, stage, time: t });
      for (let t = 1; t <= d.T; t++) {
        const tt = X.gates(t);
        const gs = [];
        if (full && t === 1) gs.push(txt(X.h0));
        C.gates.filter((g) => C.fw[g] === 'g').forEach((g) => {
          const cand = g === C.cand;
          gs.push(...sum(g, t, 'h', t - 1), act(cand ? 'k' : 'g.' + g, t, cand), ...el(V('a.' + g, t).ids, ['dot', 'affine']), ...el(V(cand ? 'k' : 'g.' + g, t).ids, cand ? cid.tanh : cid.sig));
        });
        const names = C.gates.filter((g) => C.fw[g] === 'g').map((g) => '$' + V(g === C.cand ? 'k' : 'g.' + g, t).tex(0) + '$').join(', ');
        out.push(item(tt + names, ['g' + t + '_' + k], gs, hl('gate', t)));
        if (C.mem) {
          out.push(item(tt + X.mem, ['m' + t + '_' + k], [
            m(V('c', t).tex(k) + ' = ' + V('g.f', t).tex(k) + od + V('c', t - 1).tex(k) + ' + ' + V('g.i', t).tex(k) + od + V('k', t).tex(k), ['memcell', 'hadamard']),
            m('= ' + w.had(v('g.f', t), v('c', t - 1)) + ' + ' + w.had(v('g.i', t), v('k', t)) + ' = ' + c('c', t)),
          ].concat(el(V('c', t).ids, ['memcell'])), hl('h', t)));
          out.push(item(tt + X.state, ['m' + t + '_' + k], [
            m(V('h', t).tex(k) + ' = ' + V('g.o', t).tex(k) + od + '\\tanh(' + V('c', t).tex(k) + ') = ' + w.had(v('g.o', t), v('c', t).map(Math.tanh)) + ' = ' + c('h', t), ['rstate', 'tanh']),
          ].concat(el(V('h', t).ids, ['rstate'])), hl('h', t)));
        } else {
          out.push(item(tt + X.reset + ' $' + V('k', t).tex(0) + '$', ['k' + t + '_' + k], [
            m(V('m', t).tex(k) + ' = ' + V('g.r', t).tex(k) + od + V('h', t - 1).tex(k) + ' = ' + w.had(v('g.r', t), v('h', t - 1)) + ' = ' + c('m', t), ['gate', 'hadamard']),
          ].concat(sum('h', t, 'm', t), [act('k', t, true)], el(V('m', t).ids, ['gate']), el(V('a.h', t).ids, ['dot', 'affine']), el(V('k', t).ids, cid.tanh)), hl('cand', t)));
          out.push(item(tt + X.mix, ['m' + t + '_' + k], [
            m(V('h', t).tex(k) + ' = (1 - ' + V('g.z', t).tex(k) + ')' + od + V('h', t - 1).tex(k) + ' + ' + V('g.z', t).tex(k) + od + V('k', t).tex(k), ['gru', 'hadamard']),
            m('= ' + w.had(v('g.z', t).map((q) => 1 - q), v('h', t - 1)) + ' + ' + w.had(v('g.z', t), v('k', t)) + ' = ' + c('h', t)),
          ].concat(el(V('h', t).ids, ['gru'])), hl('h', t)));
        }
      }
      d.outs.forEach((t) => {
        const sv = V('s', t);
        const lines = [m(sv.tex(k) + ' = ' + N.M('V', k) + '\\,' + V('h', t).tex(k) + ' + ' + N.M('by', k) + ' = ' + w.mul(P('V'), v('h', t)) + ' + ' + w.mat(P('by'), 4, true) + ' = ' + w.col(w.vals(sv.ids)), ['affine'])].concat(el(sv.ids, ['dot', 'affine']));
        if (!Q.lin) lines.push(m(V('yh', t).tex(k) + ' = ' + (s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}') + '(' + sv.tex(k) + ') = ' + c('yh', t), [s.out === 'sig' ? 'sigmoid' : 'softmax']), ...el(V('yh', t).ids, [s.out === 'sig' ? 'sigmoid' : 'softmax']));
        out.push(item(X.out(t, d.all), ['fo_' + k], lines, hl('o', t)));
      });
      return out;
    };

    const blocks = [];
    const V = (r, t) => vecOf(M, r, t);
    const val = (r, t) => W.vals(V(r, t).ids);
    const gval = (r, t) => W.vals(V(r, t).ids, bar);
    const P = (key) => W.vals(parOf(M, key));
    // ---------- A
    const inL = [m(J(d.T).map((t) => V('x', t).tex(0) + ' = ' + W.col(val('x', t))).join(',\\quad '), ['unroll']), m(['h'].concat(C.mem ? ['c'] : []).map((r) => V(r, 0).tex(0) + ' = ' + W.col(val(r, 0))).join(',\\quad '), C.mem ? ['rstate', 'memcell'] : ['rstate'])];
    const three = (ks) => m(ks.map((q) => N.M(q, n) + ' = ' + W.mat(P(q))).join(',\\quad '));
    const parL = C.gates.map((g) => Object.assign(three(['U' + g, 'W' + g, 'b' + g]), { c: ['gate'] })).concat([three(['V', 'by']), txt(X.shared)]);
    blocks.push({ key: 'A', title: X.A, graph: 'fw', items: [item(X.seq, [], inL, { phase: 'fw', stage: 'x' }), item(X.par, [], parL, { phase: 'fw', stage: 'p' })].concat(fwItems(M, n, true, 'fw')) });
    // ---------- B
    const lk = 'loss_' + n;
    const bI = d.outs.map((t) => {
      const x = BY[d.all ? 'Lt.' + t : 'L'];
      const ls = [];
      if (s.loss === 'mse') x.yh.forEach((h, k) => ls.push(e(BY[h].tex + ' - ' + BY[x.y[k]].tex + ' = ' + nt(M.g[h]) + ' - ' + pn(M.g[x.y[k]]) + ' = ' + nt(M.g[h] - M.g[x.y[k]]))));
      const q = W.more(x.id);
      ls.push(m(x.tex + ' = ' + x.ftex, [s.loss]), Object.assign(m('= ' + W.num(x.id) + ' = ' + nt(M.g[x.id], 5), s.loss === 'mse' ? ['mse'] : [s.loss, 'ln']), q.length ? { more: q } : {}));
      return item(X.err(t, d.all), [lk], ls, { phase: 'fw', stage: 'L', time: t });
    });
    if (d.all) bI.push(item(X.loss, [lk], [Object.assign(m(BY.L.tex + ' = ' + BY.L.ftex + ' = ' + W.num('L') + ' = ' + nt(M.g.L, 5), ['sum']), { more: W.more('L') })], { phase: 'fw', stage: 'L' }));
    blocks.push({ key: 'B', title: X.B, graph: null, items: bI });
    // ---------- C
    const cI = [];
    const bw = (stage, t) => ({ phase: 'bw', stage, time: t });
    const gel = (ids, con) => [].concat(...ids.map((id) => {
      const [f, q, r] = [W.gradF(id), W.grad(id), nt(bar[id])];
      return q === r || q === '(' + r + ')' ? [e(W.dN(id) + ' = ' + f + ' = ' + r, con)] : [e(W.dN(id) + ' = ' + f), e('= ' + q + ' = ' + r, con, W.gradMore(id))];
    }));
    const dl = [txt(X.why[s.loss])];
    d.outs.forEach((t) => {
      if (d.nO > 1) dl.push(m(V('s', t).g(n) + ' = ' + V('yh', t).tex(n) + ' - ' + V('y', t).tex(0) + ' = ' + W.col(val('yh', t)) + ' - ' + W.col(val('y', t), 4, true) + ' = ' + W.col(gval('s', t)), ['delta']));
      J(d.nO).forEach((i) => {
        const [h, y] = ['yh.' + t + '.' + i, 'y.' + t + '.' + i];
        dl.push(e(N.dy(t, i, n)[1] + ' = ' + BY[h].tex + ' - ' + BY[y].tex + ' = ' + nt(M.g[h]) + ' - ' + pn(M.g[y]) + ' = ' + nt(bar[M.oid(t, i)]), ['delta']));
      });
    });
    cI.push(item(M.lin ? X.doutLin : X.dout, ['dy_' + n], dl, bw('o')));
    /** Градиент матрицы — сумма внешних произведений по моментам времени; сдвига — сумма ошибок. */
    const gather = (key, ts, er, inp) => {
      const nm = N.dL(N.M(key, 0), n);
      const ids = parOf(M, key);
      const one1 = ids.length * (inp ? ids[0].length : 1) === 1;
      const sumT = ts.map((t) => V(er, t).g(n) + (inp ? '\\,' + (inp(t).ids.length > 1 ? (/\^|_/.test(inp(t).tex(n)) ? '(' + inp(t).tex(n) + ')' : inp(t).tex(n)) + '^{\\mathsf T}' : inp(t).tex(n)) : '')).join(' + ');
      const nums = ts.map((t) => (inp ? W.outer(gval(er, t), W.vals(inp(t).ids)) : W.col(gval(er, t), 4, ts.indexOf(t) > 0))).join(' + ');
      const res = W.mat(W.vals(ids, bar));
      const l = one1 ? [] : [m(nm + ' = ' + sumT, ['sharedw', 'bptt']), m('= ' + nums + (nums === res ? '' : ' = ' + res), inp ? ['outer'] : ['sum'])];
      const all = [].concat(...ids);
      return l.concat(one1 ? gel(all, ['sharedw', 'bptt']).map((q) => Object.assign(q, { form: undefined })) : gel(all, ['gradient']));
    };
    cI.push(item(X.gv, ['gv_' + n], gather('V', d.outs, 's', (t) => V('h', t)).concat(gather('by', d.outs, 's', null)), bw('o')));
    for (let t = d.T; t >= 1; t--) {
      const nx = t < d.T;
      const hasO = d.outs.includes(t);
      const lines = [txt(nx ? X.next : X.last)];
      const te = gradVec(M, W, 'h', t);
      if (te.length) lines.push(m(V('h', t).g(n) + ' = ' + te.map((q) => q[0]).join(' + '), ['bptt', 'paths']), m('= ' + te.map((q) => q[1]).join(' + ') + ' = ' + W.col(gval('h', t))));
      lines.push(...gel(V('h', t).ids, ['bptt', 'paths']));
      const rt = (r, f) => J(d.nH).map((i) => f(M.g[r + '.' + (t + 1) + '.' + i])).map((q) => '$' + nt(q, 2) + '$').join(', ');
      if (C.mem) {
        const cs = gradVec(M, W, 'c', t);
        lines.push(m(V('c', t).g(n) + ' = ' + cs.map((q) => q[0]).join(' + '), ['cec', 'paths']), m('= ' + cs.map((q) => q[1]).join(' + ') + ' = ' + W.col(gval('c', t))));
        lines.push(...gel(V('c', t).ids, ['cec']));
        if (nx) lines.push(txt(X.road.lstm(rt('f', (q) => q))));
      } else if (nx) lines.push(txt(X.road.gru(rt('z', (q) => 1 - q))));
      cI.push(item(X.back(t) + (C.mem ? X.bc : X.bh), ['b' + t + '_' + n], lines, bw('h', t)));
      // ошибки вентилей и кандидата
      const el = [];
      (C.mem ? ['g.f', 'a.f', 'g.i', 'a.i', 'g.o', 'a.o', 'k', 'a.c'] : ['k', 'a.h', 'm', 'g.r', 'a.r', 'g.z', 'a.z']).forEach((r) => {
        const [f, nums] = gradVec(M, W, r, t)[0];
        const dl1 = r[0] === 'a';
        el.push(m(V(r, t).g(n) + ' = ' + f + ' = ' + nums + ' = ' + W.col(gval(r, t)), dl1 ? ['delta', 'dact'] : ['chain', 'hadamard']), ...gel(V(r, t).ids, dl1 ? ['delta', 'dact'] : ['chain']));
      });
      cI.push(item(X.back(t) + X.be, ['e' + t + '_' + n], el, bw('gate', t)));
    }
    C.gates.forEach((g) => {
      const mem = !C.mem && g === C.cand ? (t) => V('m', t) : (t) => V('h', t - 1);
      cI.push(item(X.gg(gn(g)), ['g' + g + '_' + n], gather('U' + g, J(d.T), 'a.' + g, (t) => V('x', t)).concat(gather('W' + g, J(d.T), 'a.' + g, mem), gather('b' + g, J(d.T), 'a.' + g, null)), Object.assign(bw('p'), { gate: g })));
    });
    if (s.clip > 0) {
      const grp = C.gates.map((g) => [g, M.nodes.filter((x) => x.kind === 'param' && x.g === g)]).concat([['y', M.nodes.filter((x) => x.kind === 'param' && !x.g)]]);
      const sq = grp.map(([, l]) => l.reduce((q, x) => q + bar[x.id] ** 2, 0));
      const tot = sq.reduce((q, v) => q + v, 0);
      cI.push(item(X.clip, ['cl_' + n], [txt(X.sq)].concat(grp.map(([g, l], k) => m('S^{' + g + '} = ' + l.map((x) => K.sqTex(pn(bar[x.id]))).join(' + ') + ' = ' + nt(sq[k]))), [
        m(N.gn(n)[1] + ' = \\sqrt{' + grp.map(([g]) => 'S^{' + g + '}').join(' + ') + '} = \\sqrt{' + nt(tot) + '} = ' + nt(M.norm), ['norm', 'clipping']),
        m(N.kc(n)[1] + ' = \\min\\Bigl(1,\\ \\frac{' + nt(s.clip) + '}{' + nt(M.norm) + '}\\Bigr) = ' + nt(M.kap), ['clipping']), txt(M.kap < 1 ? X.cut : X.noCut),
      ]), bw('p')));
    }
    blocks.push({ key: 'C', title: X.C, graph: 'bw', items: cI });
    // ---------- D
    const eta = s.eta * M.kap;
    const et = '(-' + nt(s.eta, 6) + (s.clip > 0 ? '\\cdot ' + nt(M.kap, 6) : '') + ')';
    const upd = (key) => {
      const ids = parOf(M, key);
      const one1 = ids.length * ids[0].length === 1;
      const l = one1 ? [] : [m(N.M(key, n + 1) + ' = ' + W.mat(W.vals(ids), 6) + ' + ' + et + '\\cdot ' + W.mat(W.vals(ids, bar), 6, true) + ' = ' + W.mat(W.vals(ids, M2.g), 6), ['gdstep'])];
      return l.concat([].concat(...ids).map((id) => {
        const q = e(M2.BY[id].tex + ' = ' + nt(M.g[id], 6) + ' + ' + et + '\\cdot ' + pn(bar[id], 6) + ' = ' + nt(M2.g[id], 6), ['gdstep'], XP ? XP.step(M.g[id], eta, bar[id], M2.g[id]) : null);
        return one1 ? Object.assign(q, { form: undefined }) : q;
      }));
    };
    const D = [item(X.updV, ['uv_' + n], upd('V').concat(upd('by')), { phase: 'up', stage: 'o' })];
    C.gates.forEach((g) => D.push(item(GATE[kind][lg][g][0], ['u' + g + '_' + n], upd('U' + g).concat(upd('W' + g), upd('b' + g)), { phase: 'up', stage: 'p', gate: g })));
    blocks.push({ key: 'D', title: X.D(nt(s.eta, 6)), graph: 'up', items: D });
    // ---------- E
    const eI = fwItems(M2, n + 1, false, 're');
    const ratio = M2.g.L > 0 ? M.g.L / M2.g.L : Infinity;
    eI.push(item(X.cmp, ['loss_' + (n + 1)], d.outs.map((t) => m(V('yh', t).tex(0) + ':\\ ' + W.col(val('yh', t)) + '\\ \\to\\ ' + W.col(W.vals(V('yh', t).ids, M2.g)))).concat([
      m('L:\\ ' + nt(M.g.L, 5) + '\\ \\to\\ ' + nt(M2.g.L, 5)), txt(M2.g.L < M.g.L ? X.down(Number.isFinite(ratio) ? nt(ratio, 2) : '\\infty', +ratio.toFixed(2)) : X.up1)]), { phase: 're', stage: 'L' }));
    eI[0].title = X.re + ' · ' + eI[0].title;
    blocks.push({ key: 'E', title: X.E, graph: 're', items: eI });
    return { t: n, blocks };
  }

  Object.assign(G, { vecOf, parOf, writer, gradVec, odOf, TT, sheet, SH });
  G.KINDS.forEach((k) => { MC.nnArch[k].sheet = sheet; });
})(typeof window !== 'undefined' ? window : globalThis);
