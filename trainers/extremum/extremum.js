/* =====================================================================================
 * Тренажёр «Экстремумы» — плагин ядра MC.bpTrainer.make: десять форматов задач (MC.nnArch.<kind>).
 *
 *   plot   {pts: ['x; y', …]}  — прочитать график-ломаную: локальные и глобальные максимумы и минимумы, концы отрезка
 *   crit   {f}                 — критические точки и смена знака f′
 *   kink   {f}                 — экстремум там, где производной нет: модуль, корень
 *   second {f}                 — вторая производная; если она равна нулю — старшие
 *   seg    {f, a, b}           — наибольшее и наименьшее значение на отрезке
 *   line   {f, set}            — на интервале, луче или всей прямой: границы и достигаются ли они
 *   param  {f, conds}          — найти a и b, при которых у функции заданный экстремум
 *   opt    {q, y, a, b, goal}  — задача на оптимизацию: величина, связь, область, ответ
 *   two    {f}                 — функция двух переменных: определитель матрицы Гессе, седло
 *   lagr   {f, g, c}           — условный экстремум: метод множителей Лагранжа
 *
 * Все точки, знаки и значения находит движок (engine.js). build кладёт величины в D.steps, модель для рисунков — в D.lm.
 * Ответ-список («−1; 2»), ответ-точки («(0; 0), (1; 1)») и ответ-формула — поля type: 'text'; порядок в списке не важен,
 * сколько точек искать — не подсказывается. Общие детали полей — MC.limit.kit. Тексты — steptext.js, help.js, texts.js.
 *
 * Соглашения (сказаны на странице): локальный экстремум ищем во внутренних точках; концы отрезка участвуют только в споре
 * за глобальный; критическая точка — та, где f′ = 0 или f′ не существует, а сама функция определена.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.expr;
  const S = MC.limSeries;
  const L = MC.limit;
  const N = MC.extEngine;
  const R = String.raw;
  const LG = L.LG;
  const KINDS = ['plot', 'crit', 'kink', 'second', 'seg', 'line', 'param', 'opt', 'two', 'lagr'];
  const LIM = { src: 80, nodes: [4, 9], pts: 4, size: 1e5, far: 60 };
  const li = L.li;
  const DEC = (l) => (l === 'en' ? '.' : ',');
  const semi = (l) => (l === 'en' ? ', ' : '; ');
  const comp = L.comp;
  const { src, ev, close } = L;
  const num$ = (v) => ({ t: 'num', v });
  const paren = (n) => (/^(num|var|const|fn|paren)$/.test(n.t) ? n : { t: 'paren', a: n });
  /** Число → дерево: точная запись (√2, 1/3, e), отрицательное — в скобках. */
  function numAst(v) {
    const e = S.exact(v);
    const c = X.compile(e ? e.src : String(+v.toPrecision(10)), []);
    const n = c.ok ? c.ast : num$(v);
    return n.t === 'num' || n.t === 'const' || n.t === 'fn' ? n : { t: 'paren', a: n };
  }
  const plug = (ast, o) => { const m = {}; Object.keys(o).forEach((k) => { m[k] = numAst(o[k]); }); return X.substitute(ast, m); };
  const nt = (v, l) => (v === Infinity ? R`+\infty` : v === -Infinity ? R`-\infty` : L.limTex({ kind: 'num', v }, l));
  const txt = (v, l) => (v === Infinity ? '+∞' : v === -Infinity ? '-∞' : (S.exact(v) || { src: String(+v.toPrecision(7)) }).src.replace('.', DEC(l)));
  const ptT = (q, l) => '(' + nt(q.x, l) + (l === 'en' ? R`,\ ` : R`;\ `) + nt(q.y, l) + ')';

  /* ------------------------------------ списки и точки ------------------------------------ */
  const NONE = /^(нет|нет точек|нигде|ни одной|пусто|none|no|nowhere|empty|yo[‘'’ʻ]?q|bo[‘'’ʻ]?sh|∅|\{\s*\})\.?$/i;
  const clean = (s) => String(s == null ? '' : s).trim().replace(/−/g, '-').replace(/[{}]/g, '').replace(/\.$/, '');
  /** «−1; 2», «x = ±1», «1 и 3» → [{v, ast, s}] | [] («нет») | null (не прочиталось). */
  function readList(s, l) {
    const t = clean(s);
    if (!t) return null;
    if (NONE.test(String(s).trim())) return [];
    let parts = /;/.test(t) ? t.split(';') : t.split(l === 'en' ? /,|\s+and\s+/ : /,\s+|\s+(?:и|va)\s+/);
    parts = parts.map((q) => q.trim().replace(/^[xy]_?\{?\d*\}?\s*=\s*/i, '')).filter(Boolean);
    const out = [];
    for (const q of parts) {
      const both = /^(±|\+-|\+\/-)\s*(.+)$/.exec(q);
      for (const z of both ? ['-(' + both[2] + ')', both[2]] : [q]) {
        const r = L.readLim(z);
        if (!r || r.kind !== 'num') return null;
        out.push({ v: r.v, ast: r.ast, s: z.replace(/^-\((.*)\)$/, '-$1') });
      }
    }
    return out.length ? out : null;
  }
  /** «(0; 0), (1; −2)» → [{x, y}]; одна точка — можно без скобок. */
  function readPairs(s, l) {
    const t = clean(s).replace(/[A-Za-z]\w*\s*=?\s*(?=\()/g, (m) => (/^(sqrt|cbrt|ln|exp|abs|sin|cos)$/i.test(m.trim()) ? m : ''));
    if (NONE.test(String(s).trim())) return [];
    const groups = [];
    let d = 0;
    let st = -1;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '(' && !d++) st = i + 1;
      else if (t[i] === ')' && !--d) groups.push(t.slice(st, i));
    }
    const list = groups.length && groups.every((g) => /[;,]/.test(g)) ? groups : [t];
    const out = [];
    for (const g of list) {
      const cut = /;/.test(g) ? g.split(';') : l === 'en' || (g.match(/,/g) || []).length === 1 ? g.split(',') : g.split(/,\s+/);
      if (cut.length !== 2) return null;
      const [a, b] = cut.map((q) => L.readLim(q.trim().replace(/^[xy]\s*=\s*/i, '')));
      if (!a || !b || a.kind !== 'num' || b.kind !== 'num') return null;
      out.push({ x: a.v, y: b.v, s: cut.map((q) => q.trim()) });
    }
    return out.length ? out : null;
  }
  const NOW = ['нет', 'none', 'yo‘q'];
  const NOT = [R`\text{нет}`, R`\text{none}`, R`\text{yo‘q}`];

  /* ------------------------------------ поля ------------------------------------ */
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const TYPE = { max: t3('максимум', 'maximum', 'maksimum'), min: t3('минимум', 'minimum', 'minimum'), none: t3('не экстремум', 'not an extremum', 'ekstremum emas'), saddle: t3('седло', 'saddle', 'egar'), silent: t3('признак молчит', 'the test is silent', 'alomat jim') };
  const SIGN = { '+': t3('+ растёт', '+ increases', '+ o‘sadi'), '-': t3('− убывает', '− decreases', '− kamayadi') };
  const WHYP = { zero: t3('f′ = 0', 'f′ = 0', 'f′ = 0'), nod: t3('f′ не существует', 'f′ does not exist', 'f′ mavjud emas') };
  const HAS = { yes: t3('достигается', 'is attained', 'erishiladi'), no: t3('не достигается', 'is not attained', 'erishilmaydi') };
  const WHERE = { in: t3('внутри отрезка', 'inside the segment', 'kesma ichida'), end: t3('на конце', 'at an end', 'uchida'), both: t3('и там и там', 'both', 'ikkalasida ham') };
  const text = (o, l) => R`\text{` + o[l] + '}';

  /** Решён ли шаг key: до этого обозначения и названия шагов не называют найденных точек (и на контрольной тоже). */
  const found = (p, key) => !p.st || !p.st.ok || !!p.st.ok[key] || !!(p.st.seen && p.st.seen[key]);
  const PT = t3('точка', 'point', 'nuqta');
  const IV = t3('промежуток', 'interval', 'oraliq');
  /** Обозначение поля, пока точка не найдена: «точка 1», «f(точка 2)». */
  const mask = (q, m) => Object.assign(q, { mask: m });

  function kit(p, D, KIT) {
    const K = L.kit(p, D, KIT);
    const step = (key, type, block, fields, o = {}) => K.step(key, type, block, fields, Object.defineProperty(Object.assign({}, o), 'p', { value: p }));
    const pn = (j) => R`\text{` + PT[K.lg] + '~}' + j;
    const gn = (j) => R`\text{` + IV[K.lg] + '~}' + j;
    const { lg, tx, choice } = K;
    const i = li(lg);
    const many = (name, lhs, want, o) => ({
      key: name, name, lhs: /^x_/.test(lhs) ? lhs : lhs + (o.pair ? (lg === 'en' ? R`:\ (x, y)` : R`:\ (x;\,y)`) : R`:\ x`), type: 'text', role: 'list', help: o.help, deps: o.deps || [], tex: o.tex, guided: o.guided, ph: null, wrongs: [], rel: '=', chips: [[NOW[i], NOW[i]]], want,
      value: want.length ? want.map(o.one).join(o.pair && lg === 'en' ? ', ' : '; ') : NOW[i], show: want.length ? want.map(o.tex1).join(o.pair && lg !== 'en' ? R`;\ ` : lg === 'en' ? R`,\ ` : R`;\ `) : NOT[i],
      preview: o.preview, match: o.match,
    });
    /** Ответ-список чисел: порядок не важен, повтор не ошибка. other — [{v, why}]: числа, которые попадают сюда по ошибке. */
    const list = (name, lhs, want, o = {}) => many(name, lhs, want, Object.assign({
      one: (v) => txt(v, lg), tex1: (v) => nt(v, lg),
      preview: (s) => { const q = readList(s, lg); return !q ? null : q.length ? q.map((z) => X.toTeX(z.ast, DEC(lg))).join(lg === 'en' ? R`,\ ` : R`;\ `) : NOT[i]; },
      match: (s) => {
        const q = readList(s, lg);
        const same = (z, v) => close(z.v, v, z.s);
        const full = (a) => a.length && want.every((v) => a.some((z) => same(z, v))) && a.every((z) => want.some((v) => same(z, v)));
        if (!q) return { unread: 'listParse' };
        if (!q.length) return want.length ? 'listSome' : true;
        if (full(q)) return true;
        // «−1,1» вместо «−1; 1»: запятая — ещё и десятичный знак, просим точку с запятой
        const cut = lg !== 'en' && !/;/.test(s) && /,/.test(s) ? readList(String(s).replace(/,/g, ';'), lg) : null;
        if (cut && full(cut)) return { unread: 'listSep' };
        if (!want.length) return 'listNone';
        const bad = q.filter((z) => !want.some((v) => same(z, v)));
        if (!bad.length) return 'listMiss';
        const w = (o.other || []).find((c) => bad.some((z) => same(z, c.v)));
        if (w) return w.why;
        if (want.every((v) => q.some((z) => same(z, v)))) return 'listExtra';
        return bad.every((z) => want.some((v) => v && same({ v: -z.v, s: z.s.replace(/^-/, '') }, v))) ? 'sign' : '';
      },
    }, o));
    const pairs = (name, lhs, want, o = {}) => many(name, lhs, want, Object.assign({
      pair: true, one: (q) => '(' + txt(q.x, lg) + semi(lg) + txt(q.y, lg) + ')', tex1: (q) => ptT(q, lg),
      preview: (s) => { const q = readPairs(s, lg); return !q ? null : q.length ? q.map((z) => ptT(z, lg)).join(lg === 'en' ? R`,\ ` : R`;\ `) : NOT[i]; },
      match: (s) => {
        const q = readPairs(s, lg);
        const same = (z, v) => close(z.x, v.x, z.s[0]) && close(z.y, v.y, z.s[1]);
        if (!q) return { unread: 'pairParse' };
        if (!q.length) return want.length ? 'listSome' : true;
        const bad = q.filter((z) => !want.some((v) => same(z, v)));
        const all = want.every((v) => q.some((z) => same(z, v)));
        if (all && !bad.length) return true;
        if (!bad.length) return 'pairMiss';
        if (bad.some((z) => want.some((v) => same({ x: z.y, y: z.x, s: z.s.slice().reverse() }, v)))) return 'pairSwap';
        return all ? 'listExtra' : bad.some((z) => want.some((v) => close(z.x, v.x, z.s[0]) || close(z.y, v.y, z.s[1]))) ? 'pairHalf' : '';
      },
    }, o));
    /** Тип точки. */
    const type = (name, lhs, v, o = {}) => {
      const opts = o.opts || ['max', 'min', 'none'];
      const why = {};
      opts.forEach((k) => { why[k] = (v === 'max' && k === 'min') || (v === 'min' && k === 'max') ? 'swap' : ['none', 'saddle', 'silent'].includes(v) ? (v === 'none' ? 'notExt' : v === 'saddle' ? 'isSaddle' : 'isSilent') : k === 'silent' ? 'notSilent' : k === 'saddle' ? 'notSaddle' : 'isExt'; });
      return choice(name, lhs, v, opts, TYPE, Object.assign({ help: 'type', show: text(TYPE[v], lg), why }, o));
    };
    const sign = (name, lhs, v, o = {}) => choice(name, lhs, v > 0 ? '+' : '-', ['+', '-'], SIGN, Object.assign({ help: 'signs', show: v > 0 ? '+' : '-', why: { any: 'signBad' }, guided: true }, o));
    const pickW = (name, lhs, v, set, o) => choice(name, lhs, v, Object.keys(set), set, Object.assign({ show: text(set[v], lg) }, o));
    /** Значение функции в точке. */
    const at = (name, lhs, f, o, q = {}) => K.num(name, lhs, N.snap(ev(f, o)), Object.assign({ help: 'fval', at: o, src: src(plug(f, o)) }, q));
    return Object.assign({}, K, { list, pairs, type, sign, pickW, at, step, pn, gn });
  }

  /* ------------------------------------ одна переменная: общие шаги ------------------------------------ */
  const xs = (a) => a.map((q) => q.x);
  const isX = (q) => q.kind === 'max' || q.kind === 'min';
  /** Промежутки между точками смены поведения: [{a, b, mid}]. */
  function gaps(marks, a = -Infinity, b = Infinity) {
    const m = [a, ...marks.filter((x) => x > a + 1e-9 && x < b - 1e-9), b];
    return m.slice(1).map((r, i) => { const l = m[i]; return { a: l, b: r, mid: Number.isFinite(l) && Number.isFinite(r) ? (l + r) / 2 : Number.isFinite(l) ? l + 0.5 : Number.isFinite(r) ? r - 0.5 : 0 }; });
  }
  /** Самое простое число внутри промежутка: им удобно проверить знак производной. */
  function probe(q) {
    for (const s of [1, 2, 4, 10]) {
      const c = Math.round(q.mid * s) / s;
      for (const z of [0, c, c - 1 / s, c + 1 / s]) if (z > q.a + 1e-9 && z < q.b - 1e-9 && (z || s === 1)) return z;
    }
    return q.mid;
  }
  const gapTex = (q, l, v = 'x') => (Number.isFinite(q.a) && Number.isFinite(q.b) ? nt(q.a, l) + ' < ' + v + ' < ' + nt(q.b, l) : Number.isFinite(q.a) ? v + ' > ' + nt(q.a, l) : Number.isFinite(q.b) ? v + ' < ' + nt(q.b, l) : R`-\infty < ` + v + R` < +\infty`);
  /** Окно рисунка: все важные точки с запасом. */
  function win(marks, lo = -Infinity, hi = Infinity) {
    const m = marks.filter(Number.isFinite);
    if (!m.length) m.push(0);
    const [a, b] = [Math.min(...m), Math.max(...m)];
    const pad = b > a ? Math.max(0.55 * (b - a), 0.8) : Math.max(2, Math.abs(a) * 0.6);
    return [Math.max(lo, a - pad), Math.min(hi, b + pad)];
  }
  const rgOf = (w) => [w[0] + (w[1] - w[0]) * 0.03, w[1] - (w[1] - w[0]) * 0.02];
  const Fx = (s) => comp(s, ['x']).ast;
  function base(p, D, f, C, o = {}) {
    const w = o.win || win(xs(C.pts).concat(C.poles));
    D.lm = Object.assign({ kind: p.kind, f, C, pts: C.pts, poles: C.poles, d: C.d, v: 'x', win: w, rg: rgOf(w) }, o);
    return D.lm;
  }
  const dField = (k, M, o = {}) => k.expr('df', o.lhs || "f'(x)", M.d, ['x'], M.rg, Object.assign({ help: 'df', codes: [{ ast: M.f, why: 'notDer' }], tex: null }, o));
  function signFields(k, M, a, b) {
    const g = gaps(xs(M.pts).concat(M.poles).sort((u, v) => u - v), a, b);
    // вне области определения функции знака у производной нет
    M.gaps = g.map((q) => Object.assign(q, { s: Math.sign(N.ev(M.d, q.mid)) })).filter((q) => Number.isFinite(N.ev(M.f, q.mid)));
    return M.gaps.map((q, i) => mask(k.sign('s' + (i + 1), gapTex(q, k.lg), q.s, { deps: ['df', 'X'] }), k.gn(i + 1)));
  }
  /** Сменила ли знак производная вокруг точки: соседние промежутки. */
  const around = (M, x) => { const i = M.gaps ? M.gaps.findIndex((q) => Math.abs(q.b - x) < 1e-9) : -1; return i < 0 ? [] : ['s' + (i + 1), 's' + (i + 2)]; };
  function valueFields(k, M, pts, deps) {
    return pts.map((q, i) => mask(k.at('y' + (i + 1), 'f(' + nt(q.x, k.lg) + ')', M.f, { x: q.x }, { deps, wrongs: [{ v: q.x, why: 'xForY' }].concat(pts.filter((z) => z !== q).map((z) => ({ v: z.y, why: 'otherPt' }))) }), 'f(' + k.pn(M.pts.indexOf(q) + 1) + ')'));
  }

  /* ------------------------------------ форматы ------------------------------------ */
  function readNodes(a) {
    const q = (Array.isArray(a) ? a : String(a || '').split(/\n+/)).map((s) => readPairs('(' + String(s).replace(/[()]/g, '') + ')', 'ru'));
    return q.every((z) => z && z.length === 1) ? q.map((z) => ({ x: z[0].x, y: z[0].y })).sort((u, v) => u.x - v.x) : null;
  }
  function planGraph(nodes) {
    const n = nodes.length;
    const pts = nodes.slice(1, -1).map((q, i) => { const [l, r] = [q.y - nodes[i].y, nodes[i + 2].y - q.y]; return { x: q.x, y: q.y, i: i + 1, kind: l > 0 && r < 0 ? 'max' : l < 0 && r > 0 ? 'min' : 'none' }; });
    const ys = nodes.map((q) => q.y);
    const best = (v) => { const at = nodes.filter((q) => q.y === v); const e = at.filter((q) => q === nodes[0] || q === nodes[n - 1]).length; return { v, at: xs(at), w: !e ? 'in' : e === at.length ? 'end' : 'both' }; };
    return { nodes, pts, M: best(Math.max(...ys)), m: best(Math.min(...ys)) };
  }
  function buildGraph(p, D, U, KIT) {
    const G = planGraph(readNodes(p.plot.pts));
    const k = kit(p, D, KIT);
    const nd = G.nodes;
    const fn = (x) => { for (let i = 1; i < nd.length; i++) if (x <= nd[i].x + 1e-12 && x >= nd[i - 1].x - 1e-12) { const t = (x - nd[i - 1].x) / (nd[i].x - nd[i - 1].x); return nd[i - 1].y + t * (nd[i].y - nd[i - 1].y); } return NaN; };
    const [a, b] = [nd[0].x, nd[nd.length - 1].x];
    D.lm = { kind: 'plot', fn, G, pts: G.pts, win: [a - (b - a) * 0.06, b + (b - a) * 0.06], set: { a, b, ca: true, cb: true }, v: 'x' };
    k.step('t', 'g.t', 'A', G.pts.map((q, i) => k.type('t' + (i + 1), 'x = ' + nt(q.x, k.lg), q.kind, { help: 'nodeType' })));
    const of = (t) => G.pts.filter((q) => q.kind === t);
    const ends = [{ v: a, why: 'endLocal' }, { v: b, why: 'endLocal' }];
    const T = G.pts.map((_, i) => 't' + (i + 1));
    const lst = (nm, t, o) => k.list(nm, R`x_{\text{` + TYPE[t][k.lg].slice(0, k.lg === 'ru' && t === 'max' ? 4 : 3) + '}}', xs(of(t)), { help: t === 'max' ? 'locMax' : 'locMin', deps: T, other: ends.concat(of(o).map((q) => ({ v: q.x, why: 'swap' })), of(t).map((q) => ({ v: q.y, why: 'yForX' }))) });
    k.step('l', 'g.l', 'A', [lst('LX', 'max', 'min'), lst('LN', 'min', 'max')]);
    const gl = (nm, q, big) => [
      k.num(nm, big ? 'M' : 'm', q.v, { help: big ? 'gMax' : 'gMin', src: null, tex: (big ? R`\max` : R`\min`) + ' f(x)', wrongs: [{ v: q.at[0], why: 'xForY' }].concat(G.pts.filter((z) => z.kind === (big ? 'max' : 'min')).map((z) => ({ v: z.y, why: 'localNot' }))) }),
      k.list(nm === 'M' ? 'XM' : 'Xm', 'f(x) = ' + nm, q.at, { help: 'where', deps: [nm], other: [{ v: q.v, why: 'yForX' }] })];
    k.step('g', 'g.g', 'B', gl('M', G.M, true).concat(gl('m', G.m, false)));
    k.step('w', 'g.w', 'B', [k.pickW('wM', 'M', G.M.w, WHERE, { help: 'inEnd', deps: ['XM'], why: { any: 'whereBad' } }), k.pickW('wm', 'm', G.m.w, WHERE, { help: 'inEnd', deps: ['Xm'], why: { any: 'whereBad' } })]);
    Object.assign(D.lm, { final: 'w', out: G.M.v });
  }
  function buildCrit(p, D, U, KIT) {
    const f = Fx(p.crit.f);
    const C = N.crit(f);
    const k = kit(p, D, KIT);
    const M = base(p, D, f, C);
    k.step('d', 'd', 'A', [dField(k, M)]);
    k.step('c', 'c', 'A', [k.list('X', "f'(x) = 0", xs(C.pts), { help: 'zeros', deps: ['df'], other: C.poles.map((v) => ({ v, why: 'poleNot' })).concat(C.pts.map((q) => ({ v: q.y, why: 'yForX' }))) })]);
    k.step('s', 's', 'B', signFields(k, M));
    k.step('t', 't', 'B', C.pts.map((q, i) => mask(k.type('t' + (i + 1), 'x = ' + nt(q.x, k.lg), q.kind, { deps: ['X'].concat(around(M, q.x)) }), k.pn(i + 1))));
    const e = C.pts.filter(isX);
    if (e.length) k.step('v', 'v', 'C', valueFields(k, M, e, ['X']));
    Object.assign(M, { final: e.length ? 'v' : 't', out: e.length ? e[0].y : 0 });
  }
  function buildKink(p, D, U, KIT) {
    const f = Fx(p.kink.f);
    const C = N.crit(f);
    const k = kit(p, D, KIT);
    const M = base(p, D, f, C);
    const [z, n] = [C.pts.filter((q) => q.d0), C.pts.filter((q) => !q.d0)];
    k.step('c', 'k.c', 'A', [
      k.list('Z', "f'(x) = 0", xs(z), { help: 'zeros', other: n.map((q) => ({ v: q.x, why: 'kinkNotZero' })) }),
      k.list('W', R`\nexists\,f'(x)`, xs(n), { help: 'nod', other: z.map((q) => ({ v: q.x, why: 'zeroNotKink' })).concat(C.poles.map((v) => ({ v, why: 'poleNot' }))) })]);
    const slope = (v) => (Number.isFinite(v) ? { kind: 'num', v } : { kind: v > 0 ? 'inf' : '-inf' });
    n.forEach((q, i) => k.step('k' + (i + 1), 'k.k', 'B', ['l', 'r'].map((s) => mask(k.lim(s + (i + 1), "f'_{" + (s === 'l' ? '-' : '+') + '}(' + nt(q.x, k.lg) + ')', slope(q['k' + s]), { help: 'slope', guided: true, deps: ['W'], wrongs: [{ v: slope(q['k' + (s === 'l' ? 'r' : 'l')]), why: 'otherSide' }].map((w) => ({ v: w.v.kind === 'num' ? w.v.v : w.v.kind, why: w.why })) }), "f'_{" + (s === 'l' ? '-' : '+') + '}(' + k.pn(i + 1) + ')')), { x: q.x }));
    k.step('s', 's', 'B', signFields(k, M));
    k.step('t', 't', 'B', C.pts.map((q, i) => mask(k.type('t' + (i + 1), 'x = ' + nt(q.x, k.lg), q.kind, { deps: [q.d0 ? 'Z' : 'W'].concat(around(M, q.x)) }), k.pn(i + 1))));
    const e = C.pts.filter(isX);
    if (e.length) k.step('v', 'v', 'C', valueFields(k, M, e, ['Z', 'W']));
    Object.assign(M, { final: e.length ? 'v' : 't', out: e.length ? e[0].y : 0 });
  }
  function planSecond(f) {
    const C = N.crit(f);
    const dd = N.der(C.d);
    return { C, dd, q: C.pts.map((z) => { const c = N.snap(N.ev(dd, z.x)); return { x: z.x, y: z.y, kind: z.kind, c, w: Math.abs(c) < 1e-7 ? 'silent' : c > 0 ? 'min' : 'max', o: N.order(f, z.x) }; }) };
  }
  const prime = (n) => (n < 4 ? "'".repeat(n) : '^{(' + n + ')}');
  function buildSecond(p, D, U, KIT) {
    const f = Fx(p.second.f);
    const G = planSecond(f);
    const k = kit(p, D, KIT);
    const M = base(p, D, f, G.C, { plan: G, dd: G.dd });
    k.step('d', 'd', 'A', [dField(k, M)]);
    k.step('c', 'c', 'A', [k.list('X', "f'(x) = 0", xs(G.q), { help: 'zeros', deps: ['df'], other: G.q.map((q) => ({ v: q.y, why: 'yForX' })) })]);
    k.step('b', '2.d', 'B', [k.expr('dd', "f''(x)", G.dd, ['x'], M.rg, { help: 'ddf', deps: ['df'], codes: [{ ast: M.d, why: 'notDer' }] })]);
    k.step('e', '2.e', 'B', G.q.flatMap((q, i) => [
      mask(k.at('c' + (i + 1), "f''(" + nt(q.x, k.lg) + ')', G.dd, { x: q.x }, { help: 'curv', deps: ['dd', 'X'], wrongs: [{ v: 0, why: 'firstNot' }] }), "f''(" + k.pn(i + 1) + ')'),
      mask(k.type('v' + (i + 1), 'x = ' + nt(q.x, k.lg), q.w, { opts: ['max', 'min', 'silent'], help: 'verdict', deps: ['c' + (i + 1)] }), k.pn(i + 1))]));
    G.q.forEach((q, i) => {
      if (q.w !== 'silent') return;
      const dn = q.o.list[q.o.n - 1].ast;
      k.step('n' + (i + 1), '2.n', 'C', [
        k.num('n' + (i + 1), 'n', q.o.n, { help: 'order', src: null, deps: ['c' + (i + 1)], wrongs: [{ v: 2, why: 'nZero' }, { v: q.o.n - 1, why: 'nZero' }, { v: q.o.n + 1, why: 'nLate' }] }),
        k.at('q' + (i + 1), 'f^{(n)}(' + nt(q.x, k.lg) + ')', dn, { x: q.x }, { help: 'orderV', deps: ['n' + (i + 1)] }),
        k.type('t' + (i + 1), 'x = ' + nt(q.x, k.lg), q.kind, { help: 'typeN', deps: ['n' + (i + 1), 'q' + (i + 1)] })].map((z, j) => (j ? mask(z, j === 1 ? 'f^{(n)}(' + k.pn(i + 1) + ')' : k.pn(i + 1)) : z)), { x: q.x, n: q.o.n, need: 'e' });
    });
    const e = G.q.filter(isX);
    if (e.length) k.step('v', 'v', 'C', valueFields(k, M, e, ['X']));
    Object.assign(M, { final: e.length ? 'v' : D.steps[D.steps.length - 1].key, out: e.length ? e[0].y : 0 });
  }
  /** Все критические точки прямой, если их конечное число: у дробно-рациональной функции; иначе — только внутри отрезка. */
  function planSeg(o) {
    const f = Fx(o.f);
    const [a, b] = [S.at(o.a).v, S.at(o.b).v];
    const G = N.onSet(f, { a, b, ca: true, cb: true });
    if (!G) return null;
    const all = L.ratOf(f, 'x') ? N.crit(f).pts : G.C.pts.filter((q) => q.x >= a - 1e-9 && q.x <= b + 1e-9);
    return Object.assign(G, { f, a, b, all, out: all.filter((q) => !G.inside.some((z) => Math.abs(z.x - q.x) < 1e-9)) });
  }
  function buildSeg(p, D, U, KIT) {
    const G = planSeg(p.seg);
    const { f, a, b } = G;
    const k = kit(p, D, KIT);
    k.given('a', 'a', a);
    k.given('b', 'b', b);
    const w = (b - a) * 0.12;
    const M = base(p, D, f, G.C, { win: [a - w, b + w], plan: G, pts: G.inside, set: { a, b, ca: true, cb: true } });
    M.rg = [a, b];
    const smooth = G.all.every((q) => q.d0);
    k.step('d', 'd', 'A', [dField(k, M)]);
    const fs = [k.list('X', smooth ? "f'(x) = 0" : "f'(x) = 0,\\ \\nexists", xs(G.all), { help: 'zeros', deps: ['df'] })];
    if (G.out.length) fs.push(k.list('I', R`x \in ` + setTex(M.set, k.lg), xs(G.inside), { help: 'inside', deps: ['X'], other: G.out.map((q) => ({ v: q.x, why: 'outside' })) }));
    k.step('c', G.out.length ? 'seg.c' : 'c', 'A', fs);
    const cand = G.cand;
    const nm = cand.map((q, i) => (q.end === 'a' ? 'fa' : q.end === 'b' ? 'fb' : 'y' + i));
    k.step('v', 'seg.v', 'B', cand.map((q, i) => mask(k.at(nm[i], q.end ? 'f(' + q.end + ')' : 'f(' + nt(q.x, k.lg) + ')', f, { x: q.x }, { deps: q.end ? [q.end] : [G.out.length ? 'I' : 'X'], wrongs: [{ v: q.x, why: 'xForY' }].concat(cand.filter((z) => z !== q).map((z) => ({ v: z.y, why: 'otherPt' }))) }), q.end ? '' : 'f(' + k.pn(i) + ')')));
    const gl = (n, q, big) => [
      k.num(n, big ? 'M' : 'm', q.v, { help: big ? 'gMax' : 'gMin', src: null, tex: (big ? R`\max` : R`\min`) + ' f(x)', deps: nm, wrongs: G.out.map((z) => ({ v: z.y, why: 'outsideY' })).concat(cand.map((z) => ({ v: z.y, why: big ? 'notBiggest' : 'notSmallest' })), [{ v: q.at[0], why: 'xForY' }]) }),
      k.list(n === 'M' ? 'XM' : 'Xm', 'f(x) = ' + n, q.at, { help: 'where', deps: [n], other: [{ v: q.v, why: 'yForX' }] })];
    k.step('g', 'seg.g', 'C', gl('M', G.sup, true).concat(gl('m', G.inf, false)));
    Object.assign(M, { final: 'g', out: G.sup.v });
  }
  /** «(0; inf)», «[0; 3)» → {a, b, ca, cb}. */
  function readSet(s) {
    const m = /^\s*([[(\]])\s*(.+?)\s*[;,]\s*(.+?)\s*([\])[])\s*$/.exec(String(s || '').replace(/−/g, '-'));
    if (!m) return null;
    const [a, b] = [S.at(m[2]), S.at(m[3])];
    if (!a || !b || !(a.v < b.v) || a.side || b.side) return null;
    return { a: a.v, b: b.v, ca: m[1] === '[' && Number.isFinite(a.v), cb: m[4] === ']' && Number.isFinite(b.v) };
  }
  const setTex = (s, l) => (s.ca ? '[' : '(') + nt(s.a, l) + (l === 'en' ? R`,\ ` : R`;\ `) + nt(s.b, l) + (s.cb ? ']' : ')');
  const setSrc = (s) => (s.ca ? '[' : '(') + (Number.isFinite(s.a) ? txt(s.a, 'en') : '-inf') + '; ' + (Number.isFinite(s.b) ? txt(s.b, 'en') : 'inf') + (s.cb ? ']' : ')');
  function buildLine(p, D, U, KIT) {
    const f = Fx(p.line.f);
    const set = readSet(p.line.set);
    const G = N.onSet(f, set);
    const k = kit(p, D, KIT);
    const w = win(xs(G.inside).concat([set.a, set.b]), set.a, set.b);
    const pad = (w[1] - w[0]) * 0.05;
    const M = base(p, D, f, G.C, { win: [w[0] - (Number.isFinite(set.a) ? pad : 0), w[1] + (Number.isFinite(set.b) ? pad : 0)], plan: G, set, pts: G.inside });
    M.rg = [w[0] + pad, w[1] - pad];
    k.step('d', 'd', 'A', [dField(k, M)]);
    k.step('c', 'c', 'A', [k.list('X', G.inside.every((q) => q.d0) ? "f'(x) = 0" : "f'(x) = 0,\\ \\nexists", xs(G.inside), { help: 'zeros', deps: ['df'], other: G.C.poles.map((v) => ({ v, why: 'poleNot' })).concat(N.crit(f).pts.filter((q) => !G.inside.some((z) => Math.abs(z.x - q.x) < 1e-9)).map((q) => ({ v: q.x, why: 'outside' }))) })]);
    const v = G.inside.map((q, i) => mask(k.at('y' + (i + 1), 'f(' + nt(q.x, k.lg) + ')', f, { x: q.x }, { deps: ['X'], wrongs: [{ v: q.x, why: 'xForY' }] }), 'f(' + k.pn(i + 1) + ')'));
    [['a', G.l], ['b', G.r]].forEach(([e, z]) => { if (z.closed) v.push(k.at('f' + e, 'f(' + nt(z.x, k.lg) + ')', f, { x: z.x }, {})); });
    if (v.length) k.step('v', 'line.v', 'B', v);
    const e = [['a', G.l, '+'], ['b', G.r, '-']].filter((z) => !z[1].closed).map(([n, z, s]) => k.lim('l' + n, R`\lim_{x \to ` + nt(z.x, k.lg) + (Number.isFinite(z.x) ? '^{' + s + '}' : '') + '} f(x)', z.r, { help: 'endLim' }));
    if (e.length) k.step('e', 'line.e', 'B', e);
    const dep = v.concat(e).map((z) => z.name);
    const gl = (n, q, big) => [
      k.lim(n, (big ? R`\sup` : R`\inf`) + ' f', q.r, { help: big ? 'sup' : 'inf', deps: dep, wrongs: G.inside.map((z) => ({ v: z.y, why: big ? 'supLocal' : 'infLocal' })) }),
      k.pickW(big ? 'hM' : 'hm', big ? R`\max f` : R`\min f`, q.has ? 'yes' : 'no', HAS, { help: 'attained', deps: [n], why: { any: q.has ? 'isAttained' : 'notAttained' } })];
    k.step('g', 'line.g', 'C', gl('S', G.sup, true).concat(gl('J', G.inf, false)));
    Object.assign(M, { final: 'g', out: Number.isFinite(G.sup.v) ? G.sup.v : 0 });
  }

  /* ---------------- параметры ---------------- */
  function planParam(o) {
    const c = comp(o.f, ['x', 'a', 'b']);
    if (!c.ok) return null;
    const f = c.ast;
    const vars = ['a', 'b'].filter((v) => X.varsOf(f).has(v));
    const conds = o.conds.map((s) => { const q = String(s).split(';').map((z) => { const r = L.readLim(z.trim()); return r && r.kind === 'num' ? r.v : NaN; }); return q.length > 2 || q.some((z) => !Number.isFinite(z)) ? null : { x: q[0], y: q[1] }; });
    if (!vars.length || conds.some((q) => !q) || !conds.length) return null;
    const d = N.der(f);
    const eqs = [];
    conds.forEach((q) => { eqs.push({ t: 'd', x: q.x, rhs: 0, ast: X.simplify(X.substitute(d, { x: paren(numAst(q.x)) })) }); if (q.y !== undefined) eqs.push({ t: 'v', x: q.x, rhs: q.y, ast: X.simplify(X.substitute(f, { x: paren(numAst(q.x)) })) }); });
    if (eqs.length !== vars.length) return { bad: 'count' };
    const e = (n, a, b) => X.evaluate(n, { a, b });
    const row = (q) => { const z = e(q.ast, 0, 0); return { z, a: e(q.ast, 1, 0) - z, b: e(q.ast, 0, 1) - z, lin: Math.abs(e(q.ast, 2, 3) - (z + 2 * (e(q.ast, 1, 0) - z) + 3 * (e(q.ast, 0, 1) - z))) < 1e-7 }; };
    const rs = eqs.map(row);
    if (rs.some((q) => !q.lin || !Number.isFinite(q.z))) return { bad: 'lin' };
    const A = rs.map((q) => vars.map((v) => q[v]));
    const r = rs.map((q, i) => eqs[i].rhs - q.z);
    const det = vars.length === 1 ? A[0][0] : A[0][0] * A[1][1] - A[0][1] * A[1][0];
    if (Math.abs(det) < 1e-9) return { bad: 'lin' };
    const sol = (vars.length === 1 ? [r[0] / det] : [(r[0] * A[1][1] - A[0][1] * r[1]) / det, (A[0][0] * r[1] - r[0] * A[1][0]) / det]).map(N.snap);
    const val = {};
    vars.forEach((v, i) => { val[v] = sol[i]; });
    const F = X.simplify(plug(f, val));
    const C = N.crit(F);
    return { f, d, vars, conds, eqs, val, F, C, dd: N.der(C.d), at: conds.map((q) => C.pts.find((z) => Math.abs(z.x - q.x) < 1e-6)) };
  }
  function buildParam(p, D, U, KIT) {
    const G = planParam(p.param);
    const k = kit(p, D, KIT);
    const M = base(p, D, G.F, G.C, { plan: G });
    k.step('d', 'par.d', 'A', [k.expr('df', "f'(x)", G.d, ['x'].concat(G.vars), [-2.5, 2.5], { help: 'dfp', codes: [{ ast: G.f, why: 'notDer' }] })]);
    k.step('q', 'par.q', 'A', G.eqs.map((q, i) => k.expr('e' + (i + 1), 'f' + (q.t === 'd' ? "'" : '') + '(' + nt(q.x, k.lg) + ')', q.ast, G.vars, [-4, 4], { help: q.t === 'd' ? 'condD' : 'condV', deps: q.t === 'd' ? ['df'] : [], codes: [{ ast: X.substitute(q.t === 'd' ? G.f : G.d, { x: paren(numAst(q.x)) }), why: q.t === 'd' ? 'condF' : 'condDer' }].filter((c) => [...X.varsOf(c.ast)].every((v) => G.vars.includes(v))), tex: q.t === 'd' ? k.tx(X.substitute(G.d, { x: paren(numAst(q.x)) })) : k.tx(X.substitute(G.f, { x: paren(numAst(q.x)) })) })), { rhs: G.eqs.map((q) => q.rhs) });
    k.step('a', 'par.a', 'B', G.vars.map((v) => k.num(v, v, G.val[v], { help: 'letter', src: null, deps: G.eqs.map((_, i) => 'e' + (i + 1)), wrongs: G.vars.length > 1 ? [{ v: G.val[v === 'a' ? 'b' : 'a'], why: 'letterSwap' }] : [] })));
    k.step('t', 'par.t', 'C', G.conds.flatMap((q, i) => [
      k.at('c' + (i + 1), "f''(" + nt(q.x, k.lg) + ')', G.dd, { x: q.x }, { help: 'curv', guided: true, deps: G.vars, src: src(plug(G.dd, { x: q.x })) }),
      k.type('t' + (i + 1), 'x = ' + nt(q.x, k.lg), G.at[i].kind, { help: 'type', deps: ['c' + (i + 1)] })]));
    Object.assign(M, { final: 't', out: G.val[G.vars[0]] });
  }

  /* ---------------- оптимизация ---------------- */
  function planOpt(o) {
    const [q, y] = [comp(o.q, ['x', 'y']), comp(o.y, ['x'])];
    if (!q.ok || !y.ok) return null;
    const [a, b] = [S.at(o.a), S.at(o.b)];
    if (!a || !b || !(a.v < b.v)) return null;
    const f = X.simplify(X.substitute(q.ast, { y: paren(y.ast) }));
    const G = N.onSet(f, { a: a.v, b: b.v, ca: false, cb: false });
    if (!G) return null;
    const big = o.goal === 'max';
    const r = big ? G.sup : G.inf;
    return Object.assign(G, { q: q.ast, y: y.ast, f, a: a.v, b: b.v, big, best: r, x: r.at[0] });
  }
  const XB = { x: { t: 'var', n: 'xb' } };
  function buildOpt(p, D, U, KIT) {
    const G = planOpt(p.opt);
    const k = kit(p, D, KIT);
    const M = base(p, D, G.f, G.C, { plan: G, set: { a: G.a, b: G.b, ca: false, cb: false }, pts: G.inside, win: win([G.x].concat([G.a, G.b]), G.a, G.b) });
    const w = M.win[1] - M.win[0];
    M.rg = [M.win[0] + w * 0.03, M.win[1] - w * 0.03];
    k.step('m', 'opt.m', 'A', [
      k.expr('yx', 'y(x)', G.y, ['x'], M.rg, { help: 'link' }),
      k.expr('Qx', 'Q(x)', G.f, ['x'], M.rg, { help: 'target', deps: ['yx'] })]);
    k.step('o', 'opt.o', 'A', [k.lim('lo', R`x_{\min}`, { kind: Number.isFinite(G.a) ? 'num' : '-inf', v: G.a }, { help: 'domain', guided: true }), k.lim('hi', R`x_{\max}`, Number.isFinite(G.b) ? { kind: 'num', v: G.b } : { kind: 'inf' }, { help: 'domain', guided: true, deps: ['yx'] })]);
    k.step('d', 'd', 'B', [dField(k, M, { lhs: "Q'(x)", deps: ['Qx'] })]);
    const out = N.crit(G.f).pts.filter((q) => !G.inside.some((z) => Math.abs(z.x - q.x) < 1e-9));
    k.step('c', 'opt.c', 'B', [k.list('X', "Q'(x) = 0", xs(G.inside), { help: 'zeros', deps: ['df'], other: out.map((q) => ({ v: q.x, why: 'outside' })) })]);
    const one = G.inside.find((q) => Math.abs(q.x - G.x) < 1e-9);
    k.step('t', 'opt.t', 'C', G.inside.map((q, i) => mask(k.type('t' + (i + 1), 'x = ' + nt(q.x, k.lg), q.kind, { deps: ['X'] }), k.pn(i + 1))));
    k.step('g', 'opt.g', 'C', [
      k.num('xb', 'x', one.x, { help: 'bestX', src: null, deps: ['X'], wrongs: G.inside.filter((q) => q !== one).map((q) => ({ v: q.x, why: G.big ? 'notBiggest' : 'notSmallest' })) }),
      k.at('yb', 'y', G.y, { x: one.x }, { help: 'bestY', deps: ['yx', 'xb'], src: src(X.substitute(G.y, XB)), wrongs: [{ v: one.x, why: 'xForY' }] }),
      k.num('Qb', G.big ? R`Q_{\max}` : R`Q_{\min}`, G.best.v, { help: 'bestQ', deps: ['Qx', 'xb'], src: src(X.substitute(G.f, XB)), wrongs: [{ v: one.x, why: 'xForY' }] })]);
    Object.assign(M, { final: 'g', out: G.best.v });
  }

  /* ---------------- две переменные ---------------- */
  const RG2 = { x: [-2.3, 2.7], y: [-2.4, 2.6] };
  const F2 = (s) => comp(s, ['x', 'y']).ast;
  const pd = (v, w) => (w ? 'f_{' + v + w + '}' : 'f_' + v);
  function box2(pts, line = []) {
    const all = pts.map((q) => [q.x, q.y]).concat(line);
    const [x0, x1, y0, y1] = [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[1]))];
    const r = Math.max(1.4, ((x1 - x0) / 2) * (line.length ? 1.2 : 1.7), ((y1 - y0) / 2) * (line.length ? 1.2 : 1.7));
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    return { x: [cx - r, cx + r], y: [cy - r, cy + r] };
  }
  const uniqW = (a, v) => a.filter((q, i) => Number.isFinite(q.v) && Math.abs(q.v - v) > 1e-9 && a.findIndex((z) => Math.abs(z.v - q.v) < 1e-9) === i);
  function buildTwo(p, D, U, KIT) {
    const f = F2(p.two.f);
    const G = N.two(f);
    const k = kit(p, D, KIT);
    const v2 = ['x', 'y'];
    const M = D.lm = { kind: 'two', f, plan: G, pts: G.pts, v: 'x', box: box2(G.pts) };
    const e = (n, l, a, o) => k.expr(n, l, a, v2, RG2, o);
    k.step('d', 'two.d', 'A', [e('fx', pd('x'), G.fx, { help: 'part', codes: [{ ast: G.fy, why: 'partSwap' }] }), e('fy', pd('y'), G.fy, { help: 'part', codes: [{ ast: G.fx, why: 'partSwap' }] })]);
    k.step('c', 'two.c', 'A', [k.pairs('P', R`\nabla f = 0`, G.pts, { help: 'pairs', deps: ['fx', 'fy'] })]);
    k.step('h', 'two.h', 'B', [e('Hxx', pd('x', 'x'), G.H.xx, { help: 'hess', deps: ['fx'] }), e('Hxy', pd('x', 'y'), G.H.xy, { help: 'hessXY', deps: ['fx'], codes: [{ ast: G.H.xx, why: 'partSwap' }] }), e('Hyy', pd('y', 'y'), G.H.yy, { help: 'hess', deps: ['fy'] })]);
    G.pts.forEach((q, i) => {
      const j = i + 1;
      const o = { x: q.x, y: q.y };
      const pt = ptT(q, k.lg);
      const g = (n, l, ast) => k.at(n + j, l, ast, o, { help: 'hessAt', guided: true, deps: ['H' + { A: 'xx', B: 'xy', C: 'yy' }[n], 'P'] });
      k.step('p' + j, 'two.p', 'C', [g('A', 'A', G.H.xx), g('B', 'B', G.H.xy), g('C', 'C', G.H.yy),
        k.num('D' + j, 'D', q.D, { help: 'disc', deps: ['A' + j, 'B' + j, 'C' + j], src: 'A' + j + '*C' + j + ' - B' + j + '^2', srcFree: '(' + src(plug(G.H.xx, o)) + ')*(' + src(plug(G.H.yy, o)) + ') - (' + src(plug(G.H.xy, o)) + ')^2', tex: 'A C - B^2', wrongs: uniqW([{ v: q.A * q.C + q.B * q.B, why: 'discPlus' }, { v: q.A * q.C - q.B, why: 'discSq' }, { v: q.A * q.C, why: 'discNoB' }], q.D) }),
        mask(k.type('t' + j, pt, q.kind, { opts: ['max', 'min', 'saddle'], help: 'type2', deps: ['D' + j, 'A' + j] }), k.pn(j))], { pt, i });
    });
    const x = G.pts.filter(isX);
    if (x.length) k.step('v', 'v', 'C', x.map((q, i) => mask(k.at('y' + (i + 1), 'f' + ptT(q, k.lg), f, { x: q.x, y: q.y }, { deps: ['P'] }), 'f(' + k.pn(G.pts.indexOf(q) + 1) + ')')));
    Object.assign(M, { final: x.length ? 'v' : 'p' + G.pts.length, out: x.length ? x[0].z : 0 });
  }
  function planLagr(o) {
    const [f, g] = [F2(o.f), F2(o.g)];
    const c = L.readLim(String(o.c));
    return !c || c.kind !== 'num' ? null : Object.assign(N.lagr(f, g, c.v) || { pts: [] }, { f, g, c: c.v });
  }
  function buildLagr(p, D, U, KIT) {
    const G = planLagr(p.lagr);
    const k = kit(p, D, KIT);
    const near = G.line.filter((q) => Math.hypot(q[0], q[1]) < 1.7 * Math.max(1, ...G.pts.map((z) => Math.hypot(z.x, z.y))));
    const M = D.lm = { kind: 'lagr', f: G.f, plan: G, pts: G.pts, v: 'x', box: box2(G.pts, near.map((q) => q.slice(0, 2))) };
    const e = (n, l, a, other) => k.expr(n, l, a, ['x', 'y'], RG2, { help: 'part', codes: [{ ast: other, why: 'partSwap' }] });
    k.step('d', 'lag.d', 'A', [e('fx', 'f_x', G.fx, G.fy), e('fy', 'f_y', G.fy, G.fx), e('gx', 'g_x', G.gx, G.gy), e('gy', 'g_y', G.gy, G.gx)]);
    k.step('c', 'lag.c', 'B', [k.pairs('P', R`\nabla f = \lambda\nabla g`, G.pts, { help: 'pairsL', deps: ['fx', 'fy', 'gx', 'gy'] })]);
    k.step('l', 'lag.l', 'B', G.pts.map((q, i) => {
      const byX = Math.abs(X.evaluate(G.gx, q)) > 1e-7;
      const [a, b] = byX ? [G.fx, G.gx] : [G.fy, G.gy];
      return mask(k.num('l' + (i + 1), R`\lambda` + ptT(q, k.lg), q.l, { help: 'lambda', guided: true, deps: ['P'].concat(byX ? ['fx', 'gx'] : ['fy', 'gy']), src: '(' + src(plug(a, q)) + ')/(' + src(plug(b, q)) + ')', tex: byX ? R`\frac{f_x}{g_x}` : R`\frac{f_y}{g_y}`, wrongs: q.l ? [{ v: 1 / q.l, why: 'flip' }] : [] }), R`\lambda(` + k.pn(i + 1) + ')');
    }));
    k.step('v', 'v', 'C', G.pts.map((q, i) => mask(k.at('y' + (i + 1), 'f' + ptT(q, k.lg), G.f, { x: q.x, y: q.y }, { deps: ['P'], wrongs: [{ v: q.l, why: 'lamNot' }] }), 'f(' + k.pn(i + 1) + ')')));
    const dep = G.pts.map((_, i) => 'y' + (i + 1));
    const r = (v) => (v === null ? { kind: 'none' } : { kind: 'num', v });
    const zs = G.pts.map((q) => q.z);
    k.step('g', 'lag.g', 'C', [k.lim('M', R`\max f`, r(G.M), { help: 'condM', deps: dep, wrongs: G.M === null ? zs.map((v) => ({ v, why: 'condNoMax' })) : zs.filter((v) => v < G.M - 1e-9).map((v) => ({ v, why: 'notBiggest' })) }), k.lim('m', R`\min f`, r(G.m), { help: 'condM', deps: dep, wrongs: G.m === null ? zs.map((v) => ({ v, why: 'condNoMin' })) : zs.filter((v) => v > G.m + 1e-9).map((v) => ({ v, why: 'notSmallest' })) })]);
    Object.assign(M, { final: 'g', out: G.M !== null ? G.M : G.m });
  }

  const BUILD = { plot: buildGraph, crit: buildCrit, kink: buildKink, second: buildSecond, seg: buildSeg, line: buildLine, param: buildParam, opt: buildOpt, two: buildTwo, lagr: buildLagr };
  function build(p, D, U, KIT) {
    BUILD[p.kind](p, D, U, KIT);
    const names = new Set(D.given.map((g) => g.name));
    D.steps.forEach((s) => s.fields.forEach((f) => names.add(f.name)));
    D.steps.forEach((s) => s.fields.forEach((f) => { f.deps = [...new Set((f.deps || []).filter((x) => names.has(x)))]; }));
    D.steps.forEach((s) => s.fields.forEach((f) => {
      const full = f.lhs;
      if (f.mask) Object.defineProperty(f, 'lhs', { enumerable: true, get: () => (found(p, 'c') ? full : f.mask) });
    }));
  }

  /* ------------------------------------ проверка задачи ------------------------------------ */
  const FIELDS = { plot: ['pts'], crit: ['f'], kink: ['f'], second: ['f'], seg: ['f', 'a', 'b'], line: ['f', 'set'], param: ['f', 'conds'], opt: ['q', 'y', 'a', 'b', 'goal'], two: ['f'], lagr: ['f', 'g', 'c'] };
  const VARS = { param: { f: ['x', 'a', 'b'] }, opt: { q: ['x', 'y'], y: ['x'] }, two: { f: ['x', 'y'] }, lagr: { f: ['x', 'y'], g: ['x', 'y'] } };
  function validate(r, p, errors, lang) {
    const k = p.kind;
    p.lg = LG.includes(lang) ? lang : 'ru';
    const V = MC.extTexts.V[p.lg];
    const q = r[k] || r.ex || {};
    const bad = (m) => { if (!errors.includes(m)) errors.push(m); };
    const o = {};
    FIELDS[k].forEach((n) => { o[n] = n === 'pts' || n === 'conds' ? (Array.isArray(q[n]) ? q[n].map((s) => String(s).trim()).filter(Boolean) : []) : q[n] == null ? '' : String(q[n]).trim(); });
    ['f', 'q', 'y', 'g'].filter((n) => n in o).forEach((n) => {
      const vars = (VARS[k] || {})[n] || ['x'];
      const c = comp(o[n], vars);
      if (!o[n] || o[n].length > LIM.src || !c.ok) return bad(V.expr(o[n] || '—'));
      o[n] = c.src;
      if (!(k === 'opt' && n === 'q' ? X.varsOf(c.ast).size : X.varsOf(c.ast).has('x') || (k === 'lagr' && X.varsOf(c.ast).has('y')))) bad(V.noVar(o[n]));
      return null;
    });
    if (errors.length) return;
    const ok = (v) => Number.isFinite(v) && Math.abs(v) < LIM.size;
    const okP = (a) => a.every((z) => ok(z.x) && Math.abs(z.x) <= LIM.far && ok(z.y));
    /** Общие требования к функции одной переменной. */
    const one = (C, max = LIM.pts) => {
      if (C.pts.some((z) => z.kind === 'flat')) bad(V.flat);
      else if (C.pts.some((z) => z.kind === 'edge')) bad(V.edge);
      else if (!C.pts.length) bad(V.noCrit);
      else if (C.pts.length > max) bad(V.many(max));
      else if (!okP(C.pts)) bad(V.big);
    };
    try {
      if (k === 'plot') {
        const n = readNodes(o.pts);
        if (!n || n.length < LIM.nodes[0] || n.length > LIM.nodes[1]) bad(V.nodes(LIM.nodes));
        else if (n.some((z, i) => i && (z.x - n[i - 1].x < 1e-9 || Math.abs(z.y - n[i - 1].y) < 1e-9))) bad(V.level);
        else if (n.some((z) => Math.abs(z.x) > 100 || Math.abs(z.y) > 1000)) bad(V.big);
        else o.pts = n.map((z) => txt(z.x, 'en') + '; ' + txt(z.y, 'en'));
      } else if (k === 'crit' || k === 'kink' || k === 'second') {
        const f = Fx(o.f);
        const C = N.crit(f);
        one(C);
        const nod = C.pts.filter((z) => !z.d0).length;
        if (!errors.length && k !== 'kink' && nod) bad(V.smooth);
        if (!errors.length && k === 'kink' && !nod) bad(V.kink);
        if (!errors.length && k === 'second' && planSecond(f).q.some((z) => !z.o || (z.w === 'silent' && z.o.n > 5))) bad(V.order);
      } else if (k === 'seg') {
        const [a, b] = [S.at(o.a), S.at(o.b)];
        if (!a || !b || a.inf || b.inf || !(a.v < b.v) || Math.abs(a.v) > LIM.far || Math.abs(b.v) > LIM.far) return bad(V.seg);
        const G = planSeg(o);
        if (!G || G.inside.some((z) => z.kind === 'flat')) return bad(V.cont);
        if (G.all.length > 5) bad(V.many(5));
        else if (!okP(G.cand) || !okP(G.all)) bad(V.big);
      } else if (k === 'line') {
        const s = readSet(o.set);
        if (!s || (s.ca && s.cb)) return bad(V.set);
        o.set = setSrc(s);
        const G = N.onSet(Fx(o.f), s);
        if (!G || G.inside.some((z) => z.kind === 'flat')) return bad(V.cont);
        if (G.inside.length > LIM.pts) bad(V.many(LIM.pts));
        else if (!okP(G.cand)) bad(V.big);
        else if (!G.inside.length && !G.l.closed && !G.r.closed && !Number.isFinite(G.l.v) && !Number.isFinite(G.r.v)) bad(V.noCrit);
      } else if (k === 'param') {
        const G = planParam(o);
        if (!G) return bad(V.param);
        if (G.bad) return bad(G.bad === 'count' ? V.paramN : V.paramL);
        if (G.at.some((z) => !z || !isX(z) || !z.d0)) bad(V.paramX);
        else one(G.C, 5);
        if (!Object.values(G.val).every(ok)) bad(V.big);
      } else if (k === 'opt') {
        if (!['max', 'min'].includes(o.goal)) return bad(V.goal);
        const G = planOpt(o);
        if (!G) return bad(V.opt);
        if (!G.best.has || G.best.at.length !== 1) bad(V.optIn);
        else if (G.inside.length > 3) bad(V.many(3));
        else if (G.inside.some((z) => !z.d0)) bad(V.smooth);
        else if (!okP(G.inside)) bad(V.big);
      } else if (k === 'two') {
        const G = N.two(F2(o.f));
        if (!X.varsOf(F2(o.f)).has('y')) return bad(V.noVar(o.f));
        if (!G.pts.length || G.deg) bad(V.two);
        else if (G.pts.length > LIM.pts) bad(V.many(LIM.pts));
        else if (!okP(G.pts)) bad(V.big);
      } else {
        const G = planLagr(o);
        if (!G) return bad(V.lagrC);
        if (!G.pts.length || G.sing || (G.M === null && G.m === null)) bad(V.lagr);
        else if (G.pts.length > LIM.pts) bad(V.many(LIM.pts));
        else if (!okP(G.pts) || G.pts.some((z) => !ok(z.z))) bad(V.big);
      }
    } catch (e) { bad(V.unknown); }
    if (!errors.length) p[k] = o;
  }

  const answers = (D) => (D.lm.out == null ? [] : [['out', D.lm.out]]);
  function calcInfo(p) {
    const M = dataOf(p).lm;
    if (!M.f) return null;
    if (M.box) return { lhs: 'f(x' + (p.lg === 'en' ? ', ' : '; ') + 'y)', expr: src(M.f), vars: ['x', 'y'], point: { x: 1, y: 1 } };
    if (p.kind === 'opt') return { lhs: 'Q', expr: src(M.plan.q), vars: ['x', 'y'], point: { x: 1, y: 1 } };
    if (p.kind === 'param') return { lhs: 'f(x)', expr: src(M.plan.f), vars: ['x'].concat(M.plan.vars), point: Object.assign({ x: 1 }, M.plan.vars.reduce((s, v) => Object.assign(s, { [v]: 1 }), {})) };
    return { lhs: 'f(x)', expr: src(M.f), vars: ['x'], point: { x: +((M.rg[0] + M.rg[1]) / 2).toFixed(2) } };
  }
  const T = () => MC.extTexts;
  const dataOf = (p) => MC.extTrainer._pure.data(p);
  MC.nnArch = MC.nnArch || {};
  KINDS.forEach((k) => {
    MC.nnArch[k] = {
      kind: k, single: true, build, validate, answers, calcInfo,
      statement: (p, lang) => T().statement(p, lang), explain: (p, s, lang) => T().explain(p, s, lang), howto: (p, lang) => T().howto(p, lang),
      summary: (p, lang) => T().summary(p, lang), sheet: (p, lang) => MC.extSheet.sheet(p, lang),
    };
  });
  MC.extremum = { found, KINDS, LIM, FIELDS, VARS, TYPE, SIGN, WHYP, HAS, WHERE, dataOf, readList, readPairs, readNodes, readSet, setTex, setSrc, planGraph, planSecond, planSeg, planParam, planOpt, planLagr, numAst, plug, nt, txt, ptT, gaps, gapTex, probe, win, box2, isX, F2, Fx, prime };
})(typeof window !== 'undefined' ? window : globalThis);
