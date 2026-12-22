/* =====================================================================================
 * Тренажёр «Трансформер»: матрицы графа целиком и «Полная расшифровка» шага обучения — MC.nnArch.transformer.sheet.
 *
 *   sheet(p, lang, n, K) → {t: n, blocks: [{key: A…E, title, graph, items: [{title, steps, lines, hl}]}]} — формат общего
 *   листа trainers/neural-net/sheet.js. A — прямой проход (вход, головы, остальной блок, ответ), B — потери, C — обратный
 *   проход, D — обновление, E — проверка. Числа — только из графа движка (tf.js), выкладки — MC.nnBase.steps.
 *
 *   Кирпичи, которыми пользуются карточки величин и разбор (quant.js, walk.js):
 *   block(M, role, h, row) — матрица величин одной роли: ids (строки — позиции; null — закрыто маской), tex(n);
 *   writer(M, lang, K) — запись чисел: num — формула величины с числами, grad — формула градиента с числами, mat, more…
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const A = MC.nnArch.transformer;
  const R = String.raw;
  const { runOf, HN, tr3, L3, tight, GK } = A;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const BIGL = { e: 'E', p: 'P', x: 'X', c: 'C', xn: R`\tilde X`, q: 'Q', k: 'K', v: 'V', s: 'S', a: R`\alpha`, h: 'H', m: 'M', r: 'R', rn: R`\tilde R`, z: 'Z', u: 'U', f: 'F', rr: "R'", rrn: R`\tilde R'` };
  /** Какая матрица весов ведёт в величину. */
  const VIA = { q: 'Q', k: 'K', v: 'V', m: 'O', z: 'W1', f: 'W2', o: 'U', yh: 'U' };

  /** Матрица величин одной роли: строки — позиции. row — только эта позиция. */
  function block(M, role, h, row) {
    const { N, dm: d, BY } = M;
    const A1 = h == null ? '' : HN[h];
    const P = role + A1 + '.';
    const nodes = M.nodes.filter((x) => x.role === role && (h == null || x.h === h));
    if (!nodes.length) return null;
    let ids;
    let ts = [];
    if (role === 'mp') ids = [nodes.map((x) => x.id)];
    else {
      ts = [...new Set(nodes.map((x) => x.t))].sort((a, b) => a - b);
      if (row != null) ts = ts.filter((t) => t === row);
      const cols = role === 's' || role === 'a' ? J(d.S) : [...new Set(nodes.map((x) => x.i))].sort((a, b) => a - b);
      ids = ts.map((t) => cols.map((c) => (BY[P + t + '.' + c] ? P + t + '.' + c : null)));
    }
    if (!ids.length) return null;
    const single = row != null || (d.rows.length === 1 && d.T > 1 && !['x', 'xn', 'e', 'p', 'c', 'k', 'v'].includes(role));
    const tex = (n1) => {
      const n = ['x', 'e', 'p', 'c', 'xn'].includes(role) ? 0 : n1;
      if (ids.length === 1 && ids[0].length === 1) return texAt(M, ids[0][0], n);
      const sup = N.sup(h == null ? '' : N.hn(h), n);
      const bf = (y) => (d.outs.length > 1 ? y : R`{\mathbf ${y.toLowerCase()}}`);
      if (role === 'y') return d.outs.length > 1 ? 'Y' : R`\mathbf y`;
      if (role === 'yh') return (d.outs.length > 1 ? R`\hat Y` : R`\hat{\mathbf y}`) + sup;
      if (role === 'o') return (d.outs.length > 1 ? 'O' : R`\mathbf o`) + sup;
      if (role === 'mp') return R`\langle R\rangle` + sup;
      return (BIGL[role] || bf(role)) + sup + (single ? N.sub(String(ts[0])) : '');
    };
    return { role, h, ids, ts, tex, key: 'M_' + role + (A1 ? '.' + A1 : '') + (single && !['y', 'yh', 'o', 'mp'].includes(role) ? '.' + ts[0] : '') };
  }
  /** TeX величины с номером шага обучения n. */
  function texAt(M, id, n) {
    const t0 = M.t === n ? M : null;
    if (t0) return M.BY[id].tex;
    return nameAt(M, id, n);
  }
  function nameAt(M, id, n) {
    const x = M.BY[id];
    const N = M.N;
    const H = x.h != null ? N.head(x.h) : null;
    const f = { e: N.e, p: N.p, x: N.x, c: N.c, mux: N.mux, sdx: N.sdx, xn: N.xn, m: N.m, r: N.r, mua: N.mua, sda: N.sda, rn: N.rn, z: N.z, u: N.u, f: N.f, rr: N.rr, mub: N.mub, sdb: N.sdb, rrn: N.rrn, o: N.o, yh: N.yh, w1: N.w1, w2: N.w2, wo: N.wo, wu: N.wu, b1: N.b1, b2: N.b2, bu: N.bu }[x.role] || (H && { q: H.q, k: H.k, v: H.v, h: H.h, s: H.s, a: H.a, wq: H.wq, wk: H.wk, wv: H.wv }[x.role]);
    const n0 = x.data || x.kind === 'input' ? 0 : n;
    switch (x.role) {
      case 'y': return N.y(x.t, x.i)[1];
      case 'mux': case 'sdx': case 'mua': case 'sda': case 'mub': case 'sdb': return f(x.t, n0)[1];
      case 's': case 'a': return f(x.i, x.j, n0)[1];
      case 'mp': return N.mp(x.i, n0)[1];
      case 'Lt': return N.lt(x.t, n0)[1];
      case 'L': return N.L(n0)[1];
      case 'wq': case 'wk': case 'wv': case 'wo': case 'w1': case 'w2': case 'wu': return f(x.i, x.j, n0)[1];
      case 'b1': case 'b2': case 'bu': return f(x.i, n0)[1];
      default: return f(x.t, x.i, n0)[1];
    }
  }
  /** Параметр целиком: ids по строкам (сдвиг — одна строка). */
  function parBlock(M, key) {
    const w = M.net[key];
    return Array.isArray(w[0]) ? w.map((r, i) => r.map((_, j) => key + '.' + (i + 1) + '.' + (j + 1))) : [w.map((_, i) => key + '.' + (i + 1))];
  }

  const UX = tr3({
    only: [R`Виден только один ключ, поэтому вес равен $1$.`, R`Only one key is visible, so the weight is $1$.`, R`Faqat bitta kalit ko‘rinadi, shuning uchun vazn $1$ ga teng.`],
    off: ['Нейрон выключен: ReLU даёт ноль.', 'The neuron is off: ReLU gives zero.', 'Neyron o‘chiq: ReLU nol beradi.'],
    on: ['Нейрон включён: ReLU пропускает число без изменений.', 'The neuron is on: ReLU passes the number unchanged.', 'Neyron yoqiq: ReLU sonni o‘zgarishsiz o‘tkazadi.'],
    zeroMu: [R`Путь через $\mu$ внутри $\sigma$ даёт ноль: сумма отклонений от среднего равна нулю.`, R`The path through $\mu$ inside $\sigma$ gives zero: the deviations from the mean add up to zero.`, R`$\sigma$ ichidagi $\mu$ orqali yo‘l nol beradi: o‘rtachadan chetlanishlar yig‘indisi nolga teng.`],
  });

  /** Запись чисел графа M. */
  function writer(M, lang, K) {
    const lg = L3(lang);
    const X = UX[lg];
    const { g, bar, BY, s, dm: d } = M;
    const dg = (x, dd) => (x && Math.abs(x) < 0.01 ? Math.max(dd, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : dd);
    const nt = (x, dd = 4) => K.ntex(x, lang, dg(x, dd));
    const pn = (x, dd = 4) => K.pn(x, lang, dg(x, dd));
    const XP = MC.nnBase && MC.nnBase.steps ? MC.nnBase.steps(nt, pn, lang) : null;
    const bm = (rows) => '\\begin{bmatrix}' + rows.map((r) => r.join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
    /** Матрица чисел; 1×1 — число (par — в скобках, если отрицательное). */
    const mat = (rows, dd = 4, par = false) => (rows.length === 1 && rows[0].length === 1 ? (typeof rows[0][0] === 'string' ? rows[0][0] : (par ? pn : nt)(rows[0][0], dd)) : bm(rows.map((r) => r.map((v) => (typeof v === 'string' ? v : nt(v, dd))))));
    const vals = (ids, src = g, hole = 0) => ids.map((r) => r.map((id) => (id == null ? hole : src[id])));
    const T = (G) => G[0].map((_, j) => G.map((r) => r[j]));
    const isOne = (G) => G.length === 1 && G[0].length === 1;
    /** Произведение матриц: между числами и у числа с матрицей — точка. */
    const mul = (a, b, dd) => mat(a, dd, true) + (isOne(a) || isOne(b) ? '\\cdot ' : '') + mat(b, dd, true);
    const plus = (vs, dd) => vs.map((v, k) => (k ? pn(v, dd) : nt(v, dd))).join(' + ');
    const cN = nt(GK);
    const sq = d.dk > 1 ? '\\sqrt{' + d.dk + '}' : '';
    const dev = (x, id) => (x.mu ? '(' + nt(g[id]) + ' - ' + pn(g[x.mu]) + ')' : pn(g[id]));
    /** Формула величины с подставленными числами. */
    const num = (id) => {
      const x = BY[id];
      if (x.pairs) return x.pairs.map(([w, a]) => pn(g[a]) + '\\cdot ' + pn(g[w])).concat(x.bias ? [pn(g[x.bias])] : []).join(' + ');
      if (x.prs) {
        const q = x.prs.map(([a, b]) => pn(g[a]) + '\\cdot ' + pn(g[b])).join(' + ');
        return x.role === 's' && sq ? '\\frac{' + q + '}{' + sq + '}' : q;
      }
      if (x.ss) return x.ss.length > 1 ? '\\frac{e^{' + nt(g[BY[id].ss[x.as.indexOf(id)]]) + '}}{' + x.ss.map((q) => 'e^{' + nt(g[q]) + '}').join(' + ') + '}' : '1';
      if (x.xs && /^mu/.test(x.role)) return R`\tfrac{1}{${x.D}}\bigl(` + plus(x.xs.map((q) => g[q])) + R`\bigr)`;
      if (x.xs) return R`\sqrt{\tfrac{1}{${x.D}}\bigl(` + x.xs.map((q) => dev(x, q) + '^{2}').join(' + ') + R`\bigr)}`;
      if (x.sd) return '\\frac{' + (x.mu ? nt(g[x.x]) + ' - ' + pn(g[x.mu]) : nt(g[x.x])) + '}{' + nt(g[x.sd]) + '}';
      if (x.role === 'u') return x.act === 'relu' ? '\\max(0, ' + nt(g[x.in[0]]) + ')' : pn(g[x.in[0]]) + '\\cdot \\sigma(' + (x.act === 'gelu' ? cN + '\\cdot ' + pn(g[x.in[0]]) : nt(g[x.in[0]])) + ')';
      if (x.role === 'mp') return R`\tfrac{1}{${d.T}}\bigl(` + plus(x.in.map((q) => g[q])) + R`\bigr)`;
      if (x.act === 'sig') return '\\sigma(' + nt(g[x.in[0]]) + ')';
      if (x.act === 'softmax') return '\\frac{e^{' + nt(g[x.in[x.i - 1]]) + '}}{' + x.in.map((q) => 'e^{' + nt(g[q]) + '}').join(' + ') + '}';
      if (x.yh) {
        if (s.loss === 'mse') {
          const q = x.yh.map((h, k) => '(' + nt(g[h]) + ' - ' + pn(g[x.y[k]]) + ')^{2}').join(' + ');
          return x.yh.length > 1 ? R`\tfrac12\bigl(` + q + R`\bigr)` : R`\tfrac12\cdot ` + q;
        }
        if (s.loss === 'ce') return '-\\ln ' + nt(g[x.yh[x.y.findIndex((q) => g[q] === 1)]]);
        return R`-\bigl(` + x.yh.map((h, k) => pn(g[x.y[k]]) + '\\cdot \\ln(' + nt(g[h]) + ') + (1 - ' + nt(g[x.y[k]]) + ')\\cdot \\ln(1 - ' + nt(g[h]) + ')').join(' + ') + R`\bigr)`;
      }
      return plus(x.in.map((q) => g[q]), x.role === 'L' ? 5 : 4);
    };
    /** Выкладки величины по действиям. */
    const more = (id) => {
      if (!XP) return [];
      const x = BY[id];
      const v = g[id];
      if (x.pairs) return XP.dot(x.pairs.map(([, a]) => g[a]), x.pairs.map(([w]) => g[w]), x.bias ? g[x.bias] : null, null);
      if (x.prs) {
        const l = XP.dot(x.prs.map(([a]) => g[a]), x.prs.map(([, b]) => g[b]), null, null);
        const tot = x.prs.reduce((q, [a, b]) => q + g[a] * g[b], 0);
        if (x.role === 's' && sq) l.push({ tex: '\\frac{' + nt(tot) + '}{' + sq + '} = \\frac{' + nt(tot) + '}{' + nt(Math.sqrt(d.dk)) + '} = ' + nt(v), c: ['scaled'] });
        return l;
      }
      if (x.ss) {
        if (x.ss.length === 1) return [{ text: X.only }];
        const E = x.ss.map((q) => Math.exp(g[q]));
        const S = E.reduce((a, b) => a + b, 0);
        const q = x.as.indexOf(id);
        return x.ss.map((z, k) => ({ tex: 'e^{' + BY[z].tex + '} = e^{' + nt(g[z]) + '} = ' + nt(E[k]), c: ['exp'] })).concat([{ tex: XP.plus(E) + ' = ' + nt(S), c: ['sum'] }, { tex: x.tex + ' = \\frac{' + nt(E[q]) + '}{' + nt(S) + '} = ' + nt(v), c: ['softmax', 'attention'] }]);
      }
      if (x.xs && /^mu/.test(x.role)) {
        const S = x.xs.reduce((a, q) => a + g[q], 0);
        return [XP.sumLine(x.xs.map((q) => g[q]), S), { tex: '\\frac{' + nt(S) + '}{' + x.D + '} = ' + nt(v) }];
      }
      if (x.xs) {
        const ds = x.xs.map((q) => g[q] - (x.mu ? g[x.mu] : 0));
        const S = ds.reduce((a, b) => a + b * b, 0);
        return (x.mu ? x.xs.map((q, k) => ({ tex: BY[q].tex + ' - ' + BY[x.mu].tex + ' = ' + nt(g[q]) + ' - ' + pn(g[x.mu]) + ' = ' + nt(ds[k]) })) : [])
          .concat(ds.map((q) => ({ tex: K.sqTex(pn(q)) + ' = ' + nt(q * q) })), [XP.sumLine(ds.map((q) => q * q), S), { tex: '\\sqrt{\\frac{' + nt(S) + '}{' + x.D + '}} = \\sqrt{' + nt(S / x.D) + '} = ' + nt(v), c: [x.mu ? 'layernorm' : 'rmsnorm'] }]);
      }
      if (x.sd) return [].concat(x.mu ? [{ tex: nt(g[x.x]) + ' - ' + pn(g[x.mu]) + ' = ' + nt(g[x.x] - g[x.mu]) }] : [], [{ tex: '\\frac{' + nt(g[x.x] - (x.mu ? g[x.mu] : 0)) + '}{' + nt(g[x.sd]) + '} = ' + nt(v) }]);
      if (x.role === 'u') {
        const z = g[x.in[0]];
        if (x.act === 'relu') return [{ text: z > 0 ? X.on : X.off, c: ['relu'] }];
        const a = x.act === 'gelu' ? GK * z : z;
        const S = 1 / (1 + Math.exp(-a));
        return (x.act === 'gelu' ? [XP.prod(GK, z)] : []).concat([{ tex: '\\sigma(' + nt(a) + ') = ' + nt(S), c: ['sigmoid'], more: XP.act('sig', a, S) }, XP.prod(z, S)]);
      }
      if (x.role === 'mp') {
        const S = x.in.reduce((a, q) => a + g[q], 0);
        return [XP.sumLine(x.in.map((q) => g[q]), S), { tex: '\\frac{' + nt(S) + '}{' + d.T + '} = ' + nt(v) }];
      }
      if (x.act === 'sig') return XP.act('sig', g[x.in[0]], v);
      if (x.act === 'softmax') return XP.softmax(x.in.map((q) => g[q]), x.i - 1);
      if (x.yh && s.loss === 'mse') return x.yh.map((h, k) => ({ tex: '\\tfrac12\\cdot (' + nt(g[h]) + ' - ' + pn(g[x.y[k]]) + ')^{2} = ' + nt((g[h] - g[x.y[k]]) ** 2 / 2, 5), c: ['mse'], more: XP.mse(g[h], g[x.y[k]], 5) }));
      if (x.yh) return [];
      return [XP.sumLine(x.in.map((q) => g[q]), v)];
    };
    /** Стрелки, по которым ошибка приходит в величину: [{c, v, d, tex, src}]; нулевые по построению — отдельно. */
    const arrows = (id) => A.gradTerms(M, id).map((q) => Object.assign(q, { d: BY[q.c].d[id](g) }));
    const dNum = (q) => (q.src === M.gName(q.c)[0] ? pn(bar[q.c]) : pn(bar[q.c]) + '\\cdot ' + pn(q.d));
    const grad = (id) => arrows(id).filter((q) => q.src).map(dNum).join(' + ');
    const gradF = (id) => arrows(id).filter((q) => q.src).map((q) => q.tex).join(' + ');
    const gradMore = (id) => {
      if (!XP) return [];
      const l = arrows(id);
      const on = l.filter((q) => q.src);
      const out = on.map((q) => (q.src === M.gName(q.c)[0] ? { tex: q.tex + ' = ' + nt(q.v) } : Object.assign(XP.prod(bar[q.c], q.d, q.tex), {})));
      if (on.length > 1) out.push(XP.sumLine(on.map((q) => q.v), bar[id]));
      if (on.length < l.length && !/^y/.test(BY[l.find((q) => !q.src).c].role) && BY[id].kind !== 'input') out.push({ text: X.zeroMu });
      return out;
    };
    return { X, nt, pn, XP, mat, vals, T, mul, num, more, grad, gradF, gradMore, arrows, bm, isOne, plus, dN: (id) => M.gName(id)[1] };
  }

  const SH = tr3({
    A: ['Прямой проход: снизу вверх по блоку', 'Forward pass: up through the block', 'To‘g‘ri o‘tish: blok bo‘ylab pastdan yuqoriga'],
    B: ['Ошибка: прямой проход закончен', 'Error: the forward pass is over', 'Xatolik: to‘g‘ri o‘tish tugadi'],
    C: ['Обратный проход: сверху вниз, от потерь к матрицам внимания', 'Backward pass: down from the loss to the attention matrices', 'Teskari o‘tish: yo‘qotishdan diqqat matritsalariga yuqoridan pastga'],
    D: [(e) => 'Обновление: все параметры сразу, $\\eta = ' + e + '$', (e) => 'Update: all parameters at once, $\\eta = ' + e + '$', (e) => 'Yangilash: barcha parametrlar birdaniga, $\\eta = ' + e + '$'],
    E: ['Проверка: новые параметры на тех же токенах', 'Check: the new parameters on the same tokens', 'Tekshiruv: o‘sha tokenlarda yangi parametrlar'],
    data: ['Данные: строка — токен', 'The data: a row is a token', 'Ma’lumotlar: satr — token'],
    pos: ['Вход: эмбеддинг плюс позиция', 'The input: embedding plus position', 'Kirish: embedding plyus pozitsiya'],
    par: ['Параметры — одни на все позиции', 'The parameters — the same for all positions', 'Parametrlar — barcha pozitsiyalarga bitta'],
    shared: ['Каждая строка $X$ умножается на одни и те же матрицы: позиции отличаются только входом.', 'Every row of $X$ is multiplied by the same matrices: positions differ only in their input.', '$X$ ning har bir satri bir xil matritsalarga ko‘paytiriladi: pozitsiyalar faqat kirishi bilan farqlanadi.'],
    lastOnly: [(t) => 'Ответ читают с позиции ' + t + ', поэтому нужен только её запрос; ключи и значения — всех видимых.', (t) => 'The answer is read from position ' + t + ', so only its query is needed; keys and values — of all the visible ones.', (t) => 'Javob ' + t + '-pozitsiyadan o‘qiladi, shuning uchun faqat uning so‘rovi kerak; kalitlar va qiymatlar — barcha ko‘rinadiganlarniki.'],
    head: [(h) => 'Голова ' + h + ': ', (h) => 'Head ' + h + ': ', (h) => h + ' bosh: '],
    qkv: ['запросы, ключи, значения', 'queries, keys, values', 'so‘rovlar, kalitlar, qiymatlar'],
    s: ['оценки сходства', 'similarity scores', 'o‘xshashlik baholari'],
    a: ['веса внимания: softmax по строке', 'attention weights: softmax over the row', 'diqqat vaznlari: satr bo‘yicha softmax'],
    h: ['выход внимания: среднее значений с весами', 'attention output: the weighted mean of the values', 'diqqat chiqishi: qiymatlarning vaznli o‘rtachasi'],
    mask: [R`Будущее закрыто маской: там $-\infty$, после softmax — ровно $0$.`, R`The future is closed by the mask: $-\infty$ there, exactly $0$ after softmax.`, R`Kelajak niqob bilan yopilgan: u yerda $-\infty$, softmaxdan keyin — aynan $0$.`],
    rows1: ['Сумма каждой строки равна $1$.', 'Every row adds up to $1$.', 'Har bir satr yig‘indisi $1$ ga teng.'],
    m: ['Матрица смешивания: головы рядом, затем $W^{O}$', 'The mixing matrix: heads side by side, then $W^{O}$', 'Aralashtirish matritsasi: boshlar yonma-yon, keyin $W^{O}$'],
    r: ['Остаточная связь: вход плюс внимание', 'The residual connection: input plus attention', 'Qoldiq bog‘lanish: kirish plyus diqqat'],
    nx: ['Нормализация перед вниманием', 'Normalization before attention', 'Diqqat oldidan normallash'],
    rn: ['Нормализация строки', 'Normalization of the row', 'Satrni normallash'],
    fa: ['FFN: расширение и активация', 'FFN: expansion and activation', 'FFN: kengaytirish va aktivatsiya'],
    fb: ['FFN: обратно к ширине блока', 'FFN: back to the width of the block', 'FFN: blok kengligiga qaytish'],
    rr: ['Вторая остаточная связь: плюс FFN', 'The second residual connection: plus the FFN', 'Ikkinchi qoldiq bog‘lanish: plyus FFN'],
    rrn: ['Нормализация выхода блока', 'Normalization of the block output', 'Blok chiqishini normallash'],
    mp: ['Среднее по позициям', 'The mean over the positions', 'Pozitsiyalar bo‘yicha o‘rtacha'],
    o: ['Ответ сети', 'The network’s answer', 'Tarmoq javobi'],
    L: ['Потери', 'The loss', 'Yo‘qotish'],
    Lall: ['Потери позиций складываются.', 'The losses of the positions add up.', 'Pozitsiyalar yo‘qotishlari qo‘shiladi.'],
    dout: [R`Ошибка выхода $\delta^{\circ} = \frac{\partial L}{\partial o}$`, R`The output error $\delta^{\circ} = \frac{\partial L}{\partial o}$`, R`Chiqish xatosi $\delta^{\circ} = \frac{\partial L}{\partial o}$`],
    why: [
      { mse: R`Линейный выход и квадратичные потери: остаётся $\hat y - y$.`, bce: R`Сигмоида и бинарная перекрёстная энтропия: $\sigma'(o)$ сокращается, остаётся $\hat y - y$.`, ce: R`Softmax и перекрёстная энтропия: остаётся $\hat y - y$.` },
      { mse: R`Linear output and squared loss: what remains is $\hat y - y$.`, bce: R`Sigmoid and binary cross-entropy: $\sigma'(o)$ cancels, what remains is $\hat y - y$.`, ce: R`Softmax and cross-entropy: what remains is $\hat y - y$.` },
      { mse: R`Chiziqli chiqish va kvadratik yo‘qotish: $\hat y - y$ qoladi.`, bce: R`Sigmoida va binar kross-entropiya: $\sigma'(o)$ qisqaradi, $\hat y - y$ qoladi.`, ce: R`Softmax va kross-entropiya: $\hat y - y$ qoladi.` },
    ],
    gu: ['Градиенты выходного слоя', 'Gradients of the output layer', 'Chiqish qatlami gradiyentlari'],
    gmp: ['Назад к среднему', 'Back to the mean', 'O‘rtachaga qaytish'],
    gnorm: ['Назад через нормализацию', 'Back through the normalization', 'Normallash orqali orqaga'],
    gnormT: [R`Ошибка каждого числа приходит прямо, через $\sigma$ и (у LayerNorm) через $\mu$: сначала собираем градиенты по $\sigma$ и $\mu$, затем раздаём их числам строки.`, R`The error of every number comes directly, through $\sigma$ and (for LayerNorm) through $\mu$: first collect the gradients of $\sigma$ and $\mu$, then hand them out to the numbers of the row.`, R`Har bir sonning xatosi to‘g‘ridan-to‘g‘ri, $\sigma$ orqali va (LayerNormda) $\mu$ orqali keladi: avval $\sigma$ va $\mu$ gradiyentlarini yig‘amiz, keyin ularni satr sonlariga tarqatamiz.`],
    grr: ['Назад к выходу блока и FFN', 'Back to the output of the block and the FFN', 'Blok chiqishi va FFN ga qaytish'],
    gff: ['Назад через FFN', 'Back through the FFN', 'FFN orqali orqaga'],
    gfp: ['Градиенты весов FFN', 'Gradients of the FFN weights', 'FFN vaznlari gradiyentlari'],
    gsum: ['Веса общие, поэтому вклады позиций складываются: это и делает произведение матриц.', 'The weights are shared, so the contributions of the positions add up: this is what the matrix product does.', 'Vaznlar umumiy, shuning uchun pozitsiyalar hissalari qo‘shiladi: matritsalar ko‘paytmasi aynan shuni bajaradi.'],
    gm: ['Назад к выходу внимания', 'Back to the attention output', 'Diqqat chiqishiga qaytish'],
    fork: ['Здесь развилка: остаточная дорога и подслой. Вклады складываются.', 'There is a fork here: the residual road and the sublayer. The contributions add up.', 'Bu yerda ayri: qoldiq yo‘l va qatlamcha. Hissalar qo‘shiladi.'],
    pass: ['Сумма передаёт градиент обоим слагаемым без изменений.', 'A sum passes the gradient to both terms unchanged.', 'Yig‘indi gradiyentni ikkala qo‘shiluvchiga o‘zgarishsiz uzatadi.'],
    go: ['Градиент матрицы смешивания', 'The gradient of the mixing matrix', 'Aralashtirish matritsasi gradiyenti'],
    gh: ['Назад к головам', 'Back to the heads', 'Boshlarga qaytish'],
    ga: ['назад через softmax внимания', 'back through the softmax of attention', 'diqqat softmaxi orqali orqaga'],
    gaT: [R`У каждой строки $\overline g_i = \sum_j\alpha_{ij}g_{ij}$, где $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$; затем $\frac{\partial L}{\partial s_{ij}} = \alpha_{ij}(g_{ij} - \overline g_i)$.`, R`For every row $\overline g_i = \sum_j\alpha_{ij}g_{ij}$ with $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$; then $\frac{\partial L}{\partial s_{ij}} = \alpha_{ij}(g_{ij} - \overline g_i)$.`, R`Har bir satrda $\overline g_i = \sum_j\alpha_{ij}g_{ij}$, bunda $g_{ij} = \frac{\partial L}{\partial\alpha_{ij}}$; keyin $\frac{\partial L}{\partial s_{ij}} = \alpha_{ij}(g_{ij} - \overline g_i)$.`],
    zero: ['В каждой строке градиенты оценок дают в сумме ноль.', 'In every row the gradients of the scores add up to zero.', 'Har bir satrda baholar gradiyentlari yig‘indisi nol.'],
    gq: ['назад к запросам, ключам и значениям', 'back to queries, keys and values', 'so‘rov, kalit va qiymatlarga qaytish'],
    gp: ['градиенты матриц внимания', 'gradients of the attention matrices', 'diqqat matritsalari gradiyentlari'],
    uu: ['Выходной слой', 'The output layer', 'Chiqish qatlami'], uf: ['FFN', 'FFN', 'FFN'], uo: ['Матрица смешивания', 'The mixing matrix', 'Aralashtirish matritsasi'], up: ['матрицы внимания', 'the attention matrices', 'diqqat matritsalari'],
    re: ['Тот же прямой проход с новыми параметрами (без округления)', 'The same forward pass with the new parameters (no rounding)', 'Yangi parametrlar bilan xuddi shu to‘g‘ri o‘tish (yaxlitlashsiz)'],
    cmp: ['Что изменилось', 'What changed', 'Nima o‘zgardi'],
    down: [(k, n) => 'потери уменьшились в ' + k + (Number.isInteger(n) && !(n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 > 20)) ? ' раз' : ' раза'), (k) => 'the loss became ' + k + ' times smaller', (k) => 'yo‘qotish ' + k + ' marta kamaydi'],
    up1: [R`потери выросли: шаг $\eta$ слишком велик`, R`the loss went up: the step $\eta$ is too big`, R`yo‘qotish oshdi: $\eta$ qadam juda katta`],
  });
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

  function sheet(p, lang, n, K) {
    const s = p.transformer;
    const X = SH[L3(lang)];
    const it = runOf(p, n + 1);
    const M = it[n];
    const M2 = it[n + 1];
    const { N, dm: d, BY, bar } = M;
    const W = writer(M, lang, K);
    const { nt, pn, XP } = W;
    const m = (tex, c) => Object.assign({ tex, form: 'm' }, c ? { c } : {});
    const e = (tex, c, more) => Object.assign({ tex, form: 'e' }, c ? { c } : {}, more && more.length ? { more } : {});
    const txt = (tex) => ({ tex: tight(tex), form: 'm', text: true });
    const item = (title, steps, lines, hl) => ({ title, steps, lines, hl: hl || null });
    const hd = (h, x) => (d.nH > 1 ? X.head(HN[h]) + x : cap(x));
    const TT = (tex, one) => (one ? tex : /[\^']/.test(tex) ? '(' + tex + ')^{\\mathsf T}' : tex + '^{\\mathsf T}');
    const last = d.rows.length === 1 && d.T > 1 ? d.T : null;

    /** Прямой проход графа G (номер k); full — с поэлементными строками. */
    const fwItems = (G, k, full, phase) => {
      const w = G === M ? W : writer(G, lang, K);
      const out = [];
      const B = (role, h, row) => block(G, role, h, row);
      const v = (b, hole) => w.mat(w.vals(b.ids, G.g, hole));
      const par = (key) => w.mat(w.vals(parBlock(G, key)));
      const pv = (key) => w.vals(parBlock(G, key));
      const el = (b, c) => (full ? [].concat(...b.ids).filter(Boolean).map((id) => [e(G.BY[id].tex + ' = ' + G.BY[id].ftex), e('= ' + w.num(id) + ' = ' + w.nt(G.g[id], ['L', 'Lt'].includes(G.BY[id].role) ? 5 : 4), c, w.more(id))]) : []).flat();
      const linear = (y, x, key, bias, c) => [m(y.tex(k) + ' = ' + x.tex(k) + '\\,' + N.W(key, k) + (bias ? ' + ' + N.W(bias, k) : '') + ' = ' + w.mul(w.vals(x.ids, G.g), pv(key)) + (bias ? ' + ' + w.mat(pv(bias), 4, true) : '') + ' = ' + v(y), c)];
      const hl = (stage, h) => ({ phase, stage, h });
      const st = (key) => [key + '_' + k];
      const norm = (title, key, src, mu, sd, y, stage) => {
        const lines = [m(y.tex(k) + ' = ' + v(y), [s.norm === 'ln' ? 'layernorm' : 'rmsnorm'])];
        if (full) y.ts.forEach((t) => lines.push(...el({ ids: [[].concat(s.norm === 'ln' ? [mu + '.' + t] : [], [sd + '.' + t], y.ids[y.ts.indexOf(t)])].map((r) => r.flat()) }, [s.norm === 'ln' ? 'layernorm' : 'rmsnorm'])));
        out.push(item(title, [key], lines, hl(stage)));
      };
      const sum = (title, key, y, a, b, stage) => out.push(item(title, st(key), [m(y.tex(k) + ' = ' + a.tex(k) + ' + ' + b.tex(k) + ' = ' + w.mat(w.vals(a.ids, G.g), 4, true) + ' + ' + w.mat(w.vals(b.ids, G.g), 4, true) + ' = ' + v(y), ['residual'])].concat(el(y, ['residual'])), hl(stage)));
      if (k === 0 && full && s.pos) {
        const [x, a, b] = ['x', 'e', 'p'].map((r) => B(r));
        out.push(item(X.pos, ['px_0'], [m('X = E + P = ' + v(a) + ' + ' + v(b) + ' = ' + v(x), ['posenc'])].concat(el(x, ['posenc'])), hl('x')));
      }
      const pre = s.norm !== 'none' && s.place === 'pre';
      if (k === 0 && full && pre) norm(X.nx, 'nx_0', 'x', 'mux', 'sdx', B('xn'), 'x');
      const base = pre ? 'xn' : 'x';
      d.heads.forEach((A1, h) => {
        const q = h + 1;
        const [Q, Ke, V, S, Al, H] = ['q', 'k', 'v', 's', 'a', 'h'].map((r) => B(r, h));
        const src = last ? B(base, null, last) : B(base);
        const kv = d.cross ? B('c') : B(base);
        const kq = kv.ids.length === Ke.ids.length ? kv : Object.assign({}, kv, { ids: kv.ids.filter((_, i) => Ke.ts.includes(kv.ts[i])) });
        const lines = [].concat(linear(Q, src, 'Q' + A1, null, ['qkv']), linear(Ke, kq, 'K' + A1, null, ['qkv']), linear(V, kq, 'V' + A1, null, ['qkv']));
        if (last && full && !h) lines.unshift(txt(X.lastOnly(d.T)));
        out.push(item(hd(h, X.qkv), st('p' + q), lines.concat(el(Q, ['dot', 'qkv']), el(Ke, ['dot', 'qkv']), el(V, ['dot', 'qkv'])), hl('qkv', h)));
        const sc = d.dk > 1 ? (x) => '\\frac{' + x + '}{\\sqrt{' + d.dk + '}}' : (x) => x;
        const inf = '-\\infty';
        const masked = Al.ids.some((r) => r.includes(null));
        out.push(item(hd(h, X.s), st('s' + q), [m(S.tex(k) + ' = ' + sc(Q.tex(k) + '\\,' + TT(Ke.tex(k), w.isOne(Ke.ids))) + ' = ' + sc(w.mul(w.vals(Q.ids, G.g), w.T(w.vals(Ke.ids, G.g)))) + (masked ? '\\ \\to\\ ' : ' = ') + v(S, inf), ['scaled', 'attention'])].concat(masked && full ? [txt(X.mask)] : [], el(S, ['scaled'])), hl('s', h)));
        out.push(item(hd(h, X.a), st('a' + q), [m(Al.tex(k) + ' = \\operatorname{softmax}(' + S.tex(k) + ') = ' + v(Al, 0), ['softmax', 'attention'])].concat(full ? [txt(X.rows1)] : [], el(Al, ['softmax'])), hl('a', h)));
        out.push(item(hd(h, X.h), st('h' + q), [m(H.tex(k) + ' = ' + Al.tex(k) + '\\,' + V.tex(k) + ' = ' + w.mul(w.vals(Al.ids, G.g), w.vals(V.ids, G.g)) + ' = ' + v(H), ['attention'])].concat(el(H, ['dot', 'attention'])), hl('h', h)));
      });
      const Hs = d.heads.map((_, h) => B('h', h));
      const catT = Hs.length > 1 ? '\\bigl[' + Hs.map((q) => q.tex(k)).join('\\ ') + '\\bigr]' : Hs[0].tex(k);
      const catV = Hs[0].ids.map((_, i) => [].concat(...Hs.map((q) => q.ids[i].map((id) => G.g[id]))));
      if (s.O) {
        const y = B('m');
        out.push(item(X.m, st('mo'), [m(y.tex(k) + ' = ' + catT + '\\,' + N.W('O', k) + ' = ' + w.mul(catV, pv('O')) + ' = ' + v(y), ['multihead'])].concat(el(y, ['dot', 'multihead'])), hl('m')));
      }
      const catB = s.O ? B('m') : { tex: () => catT, ids: Hs[0].ids.map((_, i) => [].concat(...Hs.map((q) => q.ids[i]))) };
      const xr = last ? B('x', null, last) : B('x');
      if (s.res) sum(X.r, 'ra', B('r'), xr, catB, 'r');
      if (BY['rn.' + d.T + '.1']) norm(X.rn, 'na_' + k, null, 'mua', 'sda', B('rn'), 'rn');
      if (s.ffn) {
        const inB = B(BY['rn.' + d.T + '.1'] ? 'rn' : s.res ? 'r' : s.O ? 'm' : 'h', s.res || s.O || BY['rn.' + d.T + '.1'] ? null : 0);
        const inX = !s.res && !s.O && !BY['rn.' + d.T + '.1'] ? catB : inB;
        const [z, u, f] = ['z', 'u', 'f'].map((r) => B(r));
        out.push(item(X.fa, st('fa'), linear(z, inX, 'W1', 'b1', ['ffn']).concat([m(u.tex(k) + ' = \\varphi(' + z.tex(k) + ') = ' + v(u), ['act', s.ffn.act === 'relu' ? 'relu' : 'gelu'])], el(z, ['dot', 'affine']), el(u, [s.ffn.act === 'relu' ? 'relu' : 'gelu'])), hl('u')));
        out.push(item(X.fb, st('fb'), linear(f, u, 'W2', 'b2', ['ffn']).concat(el(f, ['dot', 'affine'])), hl('f')));
        if (s.res) sum(X.rr, 'rb', B('rr'), s.place === 'post' && BY['rn.' + d.T + '.1'] ? B('rn') : B('r'), f, 'rr');
        if (BY['rrn.' + d.T + '.1']) norm(X.rrn, 'nb_' + k, null, 'mub', 'sdb', B('rrn'), 'rrn');
      }
      const finRole = BY[G.fin(d.T, 1)].role;
      const finB = finRole === 'h' ? catB : B(finRole);
      const read = d.mean ? B('mp') : finB;
      const oR = M.lin ? 'yh' : 'o';
      const o = B(oR);
      const ol = [];
      if (d.mean) ol.push(m(read.tex(k) + ' = \\tfrac{1}{' + d.T + '}\\sum_t ' + R`(\cdot)_t` + ' = ' + v(read)), ...el(read, ['sum']));
      ol.push(...linear(o, read, 'U', 'bU'), ...el(o, ['dot', 'affine']));
      if (!M.lin) ol.push(m(B('yh').tex(k) + ' = ' + (s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}') + '(' + o.tex(k) + ') = ' + v(B('yh')), [s.out === 'sig' ? 'sigmoid' : 'softmax']), ...el(B('yh'), [s.out === 'sig' ? 'sigmoid' : 'softmax']));
      out.push(item(X.o, st('fo'), ol, hl('o')));
      return out;
    };

    const blocks = [];
    // ---------- A
    const dt = (r) => block(M, r).tex(0) + ' = ' + W.mat(W.vals(block(M, r).ids));
    const dl = [m((s.pos ? ['e', 'p'] : ['x']).map(dt).join(',\\quad '), s.pos ? ['posenc'] : ['matrix'])];
    if (d.cross) dl.push(m(dt('c'), ['crossatt']));
    const pl = d.heads.map((A1) => m(['Q', 'K', 'V'].map((q) => N.W(q + A1, n) + ' = ' + W.mat(W.vals(parBlock(M, q + A1)))).join(',\\quad '), ['qkv']));
    const two = (ks) => m(ks.map((q) => N.W(q, n) + ' = ' + W.mat(W.vals(parBlock(M, q)))).join(',\\quad '));
    if (s.O) pl.push(two(['O']));
    if (s.ffn) pl.push(two(['W1', 'b1']), two(['W2', 'b2']));
    pl.push(two(['U', 'bU']), txt(X.shared));
    blocks.push({ key: 'A', title: X.A, graph: 'fw', items: [item(X.data, [], dl, { phase: 'fw', stage: 'x' }), item(X.par, [], pl, { phase: 'fw', stage: 'par' })].concat(fwItems(M, n, true, 'fw')) });
    // ---------- B
    const ls = [];
    const LS = d.all ? M.lts : ['L'];
    LS.forEach((id) => {
      const x = BY[id];
      if (s.loss === 'mse') x.yh.forEach((h, k) => ls.push(e(BY[h].tex + ' - ' + BY[x.y[k]].tex + ' = ' + nt(M.g[h]) + ' - ' + pn(M.g[x.y[k]]) + ' = ' + nt(M.g[h] - M.g[x.y[k]]))));
      ls.push(m(x.tex + ' = ' + x.ftex, [s.loss]), Object.assign(m('= ' + W.num(id) + ' = ' + nt(M.g[id], 5), s.loss === 'mse' ? ['mse'] : [s.loss, 'ln']), W.more(id).length ? { more: W.more(id) } : {}));
    });
    if (d.all) ls.push(txt(X.Lall), Object.assign(m(BY.L.tex + ' = ' + BY.L.ftex + ' = ' + M.lts.map((q) => nt(M.g[q], 5)).join(' + ') + ' = ' + nt(M.g.L, 5), ['sum']), { more: W.more('L') }));
    blocks.push({ key: 'B', title: X.B, graph: null, items: [item(X.L, ['loss_' + n], ls, { phase: 'fw', stage: 'L' })] });
    // ---------- C
    const cI = [];
    const bl = (role, h, row) => block(M, role, h, row);
    const own = (b) => b && b.ids[0][0] && BY[b.ids[0].find(Boolean)].al === b.ids[0].find(Boolean);
    const gT = (b) => (b.role === 'o' || (M.lin && b.role === 'yh') || (b.ids.length === 1 && b.ids[0].length === 1) ? null : N.dL(b.tex(0), n));
    /** Имя градиента матрицы; у чисел — имя поля. */
    const gN = (b) => gT(b) || (b.ids.length === 1 && b.ids[0].length === 1 ? W.dN(b.ids[0][0]) : N.dL((M.lin ? bl('yh') : bl('o')).tex(0), n));
    const gV = (b) => W.vals(b.ids, bar);
    const gel = (ids, c) => ids.filter((id) => id && BY[id].al === id).map((id) => (W.grad(id) === nt(bar[id]) ? [e(W.dN(id) + ' = ' + W.gradF(id) + ' = ' + nt(bar[id]), c || ['chain'])] : [e(W.dN(id) + ' = ' + W.gradF(id)), e('= ' + W.grad(id) + ' = ' + nt(bar[id]), c || ['chain'], W.gradMore(id))])).flat();
    const all = (b) => [].concat(...b.ids);
    const oB = bl(M.lin ? 'yh' : 'o');
    const bw = (stage, h) => ({ phase: 'bw', stage, h });
    const dLines = [txt(X.why[s.loss])];
    d.outs.forEach((t) => J(d.nO).forEach((i) => {
      const [h, y] = ['yh.' + t + '.' + i, 'y.' + t + '.' + i];
      dLines.push(e(N.dO(t, i, n)[1] + ' = ' + BY[h].tex + ' - ' + BY[y].tex + ' = ' + nt(M.g[h]) + ' - ' + pn(M.g[y]) + ' = ' + nt(bar[M.oid(t, i)]), ['delta']));
    }));
    if (!(oB.ids.length === 1 && oB.ids[0].length === 1)) dLines.push(m(gN(oB) + ' = ' + bl('yh').tex(n) + ' - ' + bl('y').tex(n) + ' = ' + W.mat(gV(oB)), ['delta']));
    cI.push(item(X.dout, ['do_' + n], dLines, bw('o')));
    /** Градиент матрицы весов: (вход)ᵀ·(градиент выхода); сдвиг — сумма строк. */
    const catB = (() => {
      const Hs = d.heads.map((_, h) => bl('h', h));
      return Hs.length > 1 ? { tex: (k) => '\\bigl[' + Hs.map((q) => q.tex(k)).join('\\ ') + '\\bigr]', ids: Hs[0].ids.map((_, i) => [].concat(...Hs.map((q) => q.ids[i]))) } : Hs[0];
    })();
    const flow = (role) => (role === 'h' ? catB : bl(role));
    const gW = (key, inp, outB) => {
      const one = W.isOne(inp.ids);
      return m(N.dL(N.W(key, 0), n) + ' = ' + TT(inp.tex(n), one) + '\\,' + gN(outB) + ' = ' + W.mul(W.T(W.vals(inp.ids)), gV(outB)) + ' = ' + W.mat(W.vals(parBlock(M, key), bar)), ['outer', 'gradient']);
    };
    const gB = (key, outB) => m(N.dL(N.W(key, 0), n) + ' = \\sum_t ' + (outB.ids.length > 1 ? R`\Bigl(` + gN(outB) + R`\Bigr)_t` : gN(outB)) + ' = ' + W.mat(W.vals(parBlock(M, key), bar)), ['gradient']);
    const readB = d.mean ? bl('mp') : flow(BY[M.fin(d.T, 1)].role);
    cI.push(item(X.gu, ['gu_' + n], [gW('U', readB, oB), oB.ids.length > 1 ? gB('bU', oB) : m(N.dL(N.W('bU', 0), n) + ' = ' + W.mat(W.vals(parBlock(M, 'bU'), bar)), ['gradient'])].concat(gel(all({ ids: parBlock(M, 'U') }), ['gradient']), gel(all({ ids: parBlock(M, 'bU') }), ['gradient'])), bw('par')));
    /** Матричная запись градиента величин роли b: слагаемые по видам потребителей (через нормализацию — null). */
    const back = (b) => {
      const id = b.ids[0].find(Boolean);
      const cs = [...new Set(M.uses[id].map((q) => BY[q].role))];
      const parts = cs.map((r) => {
        if (r === 'mp') return { t: '\\tfrac{1}{' + d.T + '}\\,' + gN(bl('mp')), v: b.ids.map(() => gV(bl('mp'))[0].map((q) => q / d.T)) };
        if (VIA[r] && BY[M.uses[id].find((q) => BY[q].role === r)].pairs) {
          const y = bl(r);
          const w = N.W(VIA[r], n);
          const wv = W.vals(parBlock(M, VIA[r]));
          return { t: gN(y) + '\\,' + TT(w, W.isOne(wv)), v: gV(y).map((row) => wv.map((q) => q.reduce((a, x, k) => a + x * row[k], 0))), p: W.mul(gV(y), W.T(wv)) };
        }
        if (['r', 'rr'].includes(r)) return { t: gN(bl(r)), v: gV(bl(r)) };
        return null;
      });
      if (parts.includes(null)) return m(gN(b) + ' = ' + W.mat(gV(b)));
      const ps = parts.map((q) => q.p || W.mat(q.v, 4, true));
      return m(gN(b) + ' = ' + parts.map((q) => q.t).join(' + ') + ' = ' + ps.join(' + ') + (parts.length > 1 || parts[0].p ? ' = ' + W.mat(gV(b)) : ''), parts.length > 1 ? ['paths', 'residual'] : ['transpose']);
    };
    const gflow = (title, key, roles, stage, extra) => {
      const bs = roles.map((r) => flow(r)).filter((b) => b && own(b));
      if (!bs.length) return;
      const lines = [];
      bs.forEach((b) => {
        const id = b.ids[0].find(Boolean);
        const k = new Set(M.uses[id].map((q) => BY[q].role)).size;
        if (k > 1 && !/^(mu|sd)/.test(BY[M.uses[id][0]].role) && s.res) lines.push(txt(X.fork));
        lines.push(back(b), ...gel(all(b)));
      });
      cI.push(item(title, [key + '_' + n], (extra ? [txt(extra)] : []).concat(lines), bw(stage)));
    };
    const gnorm = (key, y, mu, sd, stage) => {
      const b = bl(y);
      if (!b) return;
      const ids = b.ts.flatMap((t, i) => b.ids[i].concat([sd + '.' + t], s.norm === 'ln' ? [mu + '.' + t] : []));
      cI.push(item(X.gnorm, [key + '_' + n], [txt(X.gnormT)].concat(own(b) ? [back(b)] : [], gel(ids, [s.norm === 'ln' ? 'layernorm' : 'rmsnorm'])), bw(stage)));
    };
    if (d.mean) gflow(X.gmp, 'by', ['mp'], 'o');
    if (s.ffn) {
      gnorm('bz', 'rrn', 'mub', 'sdb', 'rrn');
      gflow(X.grr, 'br', ['rr', 'f'], 'rr', s.res ? X.pass : null);
      const [z, u, f] = ['z', 'u', 'f'].map((r) => bl(r));
      cI.push(item(X.gff, ['bu_' + n], [back(u), m(gN(z) + ' = ' + gN(u) + (W.isOne(z.ids) ? '\\cdot ' : '\\odot ') + "\\varphi'(" + z.tex(n) + ') = ' + W.mat(gV(z)), W.isOne(z.ids) ? ['dact'] : ['hadamard', 'dact'])].concat(gel(all(u)), gel(all(z), ['dact', 'chain'])), bw('u')));
      const inn = flow(BY[z.ids[0][0]].pairs.map(([, a]) => BY[a].role)[0]);
      const gs = [gW('W2', u, f), gB('b2', f), gW('W1', inn, z), gB('b1', z)];
      if (d.rows.length > 1) gs.unshift(txt(X.gsum));
      cI.push(item(X.gfp, ['gf_' + n], gs.concat(...['W2', 'b2', 'W1', 'b1'].map((q) => gel(all({ ids: parBlock(M, q) }), ['gradient']))), bw('par')));
    }
    gnorm('bn', 'rn', 'mua', 'sda', 'rn');
    gflow(X.gm, 'bm', s.O ? ['r', 'm'] : ['r', 'h'], 'r');
    if (s.O) {
      const y = bl('m');
      cI.push(item(X.go, ['go_' + n], [gW('O', catB, y)].concat(gel(all({ ids: parBlock(M, 'O') }), ['gradient'])), bw('par')));
      const wv = W.vals(parBlock(M, 'O'));
      const lhs = d.nH > 1 ? '\\bigl[' + d.heads.map((_, h) => gN(bl('h', h))).join('\\ ') + '\\bigr]' : gN(bl('h', 0));
      cI.push(item(X.gh, ['bh_' + n], [m(lhs + ' = ' + gN(y) + '\\,' + TT(N.W('O', n), W.isOne(wv)) + ' = ' + W.mul(gV(y), W.T(wv)) + ' = ' + W.mat(gV(catB)), ['multihead', 'transpose'])].concat(gel(all(catB))), bw('h')));
    }
    const sq = Math.sqrt(d.dk);
    const over = d.dk > 1 ? '\\tfrac{1}{\\sqrt{' + d.dk + '}}\\,' : '';
    d.heads.forEach((A1, h) => {
      const q = h + 1;
      const [Q, Ke, V, S, Al, H] = ['q', 'k', 'v', 's', 'a', 'h'].map((r) => bl(r, h));
      const masked = Al.ids.some((r) => r.includes(null));
      const l = [txt(X.gaT), m(gN(Al) + ' = ' + gN(H) + '\\,' + TT(V.tex(n), W.isOne(V.ids)) + (masked ? '' : ' = ' + W.mul(gV(H), W.T(W.vals(V.ids)))) + (masked ? '\\ \\to\\ ' : ' = ') + W.mat(gV(Al)), ['transpose', 'attention'])];
      l.push(...gel(all(Al)));
      d.rows.forEach((i) => {
        const js = d.sees(i);
        const as = js.map((j) => 'a' + A1 + '.' + i + '.' + j);
        const mv = as.reduce((a, id) => a + M.g[id] * bar[id], 0);
        const mT = R`\overline{g}` + N.sup(N.hn(h), n) + N.sub(String(i));
        if (js.length > 1) {
          l.push(e(mT + ' = ' + as.map((id) => BY[id].tex + R`\,` + W.dN(id)).join(' + ')), e('= ' + as.map((id) => pn(M.g[id]) + '\\cdot ' + pn(bar[id])).join(' + ') + ' = ' + nt(mv), ['dot', 'softgrad'], XP ? XP.dot(as.map((id) => M.g[id]), as.map((id) => bar[id]), null, null) : null));
          js.forEach((j, c) => {
            const id = S.ids[d.rows.indexOf(i)][j - 1];
            l.push(e(W.dN(id) + ' = ' + BY[as[c]].tex + R`\,\Bigl(` + W.dN(as[c]) + ' - ' + mT + R`\Bigr)`), e('= ' + pn(M.g[as[c]]) + '\\cdot (' + nt(bar[as[c]]) + ' - ' + pn(mv) + ') = ' + nt(bar[id]), ['softgrad'], XP ? [{ tex: nt(bar[as[c]]) + ' - ' + pn(mv) + ' = ' + nt(bar[as[c]] - mv) }, XP.prod(M.g[as[c]], bar[as[c]] - mv)] : null));
          });
        } else l.push(e(W.dN(S.ids[d.rows.indexOf(i)][js[0] - 1]) + ' = 0', ['softgrad'], [{ text: W.X.only }]));
      });
      if (!W.isOne(S.ids)) l.push(m(gN(S) + ' = ' + W.mat(gV(S)), ['softgrad']));
      l.push(txt(X.zero));
      cI.push(item(hd(h, X.ga), ['bs' + q + '_' + n], l, bw('s', h)));
      const div = (G) => G.map((r) => r.map((v) => v));
      const ql = [
        m(gN(Q) + ' = ' + over + gN(S) + '\\,' + Ke.tex(n) + ' = ' + over + W.mul(gV(S), W.vals(Ke.ids)) + ' = ' + W.mat(gV(Q)), ['scaled', 'qkv']),
        m(gN(Ke) + ' = ' + over + R`\Bigl(` + gN(S) + R`\Bigr)^{\mathsf T}` + Q.tex(n) + ' = ' + over + W.mul(W.T(div(gV(S))), W.vals(Q.ids)) + ' = ' + W.mat(gV(Ke)), ['scaled', 'qkv']),
        m(gN(V) + ' = ' + TT(Al.tex(n), W.isOne(Al.ids)) + gN(H) + ' = ' + W.mul(W.T(W.vals(Al.ids)), gV(H)) + ' = ' + W.mat(gV(V)), ['attention', 'qkv']),
      ];
      cI.push(item(hd(h, X.gq), ['bq' + q + '_' + n], ql.concat(gel(all(Q), ['paths']), gel(all(Ke), ['paths']), gel(all(V), ['paths'])), bw('qkv', h)));
      const baseR = s.norm !== 'none' && s.place === 'pre' ? 'xn' : 'x';
      const src = last ? bl(baseR, null, last) : bl(baseR);
      const kv = d.cross ? bl('c') : bl(baseR);
      const kq = kv.ids.length === Ke.ids.length ? kv : Object.assign({}, kv, { ids: kv.ids.filter((_, i) => Ke.ts.includes(kv.ts[i])) });
      cI.push(item(hd(h, X.gp), ['gp' + q + '_' + n], [txt(X.gsum), gW('Q' + A1, src, Q), gW('K' + A1, kq, Ke), gW('V' + A1, kq, V)].concat(...['Q', 'K', 'V'].map((r) => gel(all({ ids: parBlock(M, r + A1) }), ['gradient', 'paths']))), bw('par', h)));
    });
    void sq;
    blocks.push({ key: 'C', title: X.C, graph: 'bw', items: cI });
    // ---------- D
    const et = '(-' + nt(s.eta, 6) + ')';
    const upd = (keys) => [].concat(...keys.map((key) => {
      const ids = parBlock(M, key);
      return [m(N.W(key, n + 1) + ' = ' + N.W(key, n) + ' + \\Bigl(-\\eta\\,' + N.dL(N.W(key, 0), n) + '\\Bigr)', ['gdstep']), m('= ' + W.mat(W.vals(ids), 6) + ' + ' + et + '\\cdot ' + W.mat(W.vals(ids, bar), 6, true) + ' = ' + W.mat(W.vals(ids, M2.g), 6), ['gdstep'])]
        .concat([].concat(...ids).map((id) => e(M2.BY[id].tex + ' = ' + nt(M.g[id], 6) + ' + ' + et + '\\cdot ' + pn(bar[id], 6) + ' = ' + nt(M2.g[id], 6), ['gdstep'], XP ? XP.step(M.g[id], s.eta, bar[id], M2.g[id]) : null)));
    }));
    const up = { phase: 'up', stage: 'par' };
    const dI = [item(X.uu, ['uu_' + n], upd(['U', 'bU']), up)];
    if (s.ffn) dI.push(item(X.uf, ['uf_' + n], upd(['W1', 'b1', 'W2', 'b2']), up));
    if (s.O) dI.push(item(X.uo, ['uo_' + n], upd(['O']), up));
    d.heads.forEach((A1, h) => dI.push(item(hd(h, X.up), ['up' + (h + 1) + '_' + n], upd(['Q' + A1, 'K' + A1, 'V' + A1]), Object.assign({ h }, up))));
    blocks.push({ key: 'D', title: X.D(nt(s.eta, 6)), graph: 'up', items: dI });
    // ---------- E
    const eI = fwItems(M2, n + 1, false, 're');
    const [L1, L2] = [M.g.L, M2.g.L];
    const cmp = [];
    d.heads.forEach((_, h) => {
      const b = bl('a', h);
      cmp.push(m(R`\alpha` + N.sup(N.hn(h), 0) + ':\\ ' + W.mat(W.vals(b.ids)) + '\\ \\to\\ ' + W.mat(W.vals(b.ids, M2.g)), ['attention']));
    });
    cmp.push(m(bl('yh').tex(n) + ':\\ ' + W.mat(W.vals(bl('yh').ids)) + '\\ \\to\\ ' + W.mat(W.vals(bl('yh').ids, M2.g))), m('L:\\ ' + nt(L1, 5) + '\\ \\to\\ ' + nt(L2, 5)), txt(L2 < L1 ? X.down('$' + (L2 > 0 ? nt(L1 / L2, 2) : '\\infty') + '$', L2 > 0 ? +(L1 / L2).toFixed(2) : 0) : X.up1));
    eI.push(item(X.cmp, ['loss_' + (n + 1)], cmp, { phase: 're', stage: 'L' }));
    eI[0].title = X.re + ' · ' + eI[0].title;
    blocks.push({ key: 'E', title: X.E, graph: 're', items: eI });
    return { t: n, blocks };
  }

  Object.assign(A, { SH, sheet, block, parBlock, writer, nameAt });
})(typeof window !== 'undefined' ? window : globalThis);
