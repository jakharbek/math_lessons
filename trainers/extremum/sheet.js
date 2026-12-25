/* =====================================================================================
 * Тренажёр «Экстремумы»: «Полная расшифровка» (MC.extSheet) — вся задача на одном листе. Общий вид листа —
 * trainers/neural-net/sheet.js; здесь — содержание: блок на этап решения, пункт на шаг ленты, строка на величину.
 *
 * sheet(p, lang)        — блоки [{key, title, graph, items}] для MC.nnSheet;
 * linesOf(p, key, lang) — строки одного шага: обозначение = формула = подстановка = значение (их же берёт walk.js);
 * more(p, f, lang)      — выкладки величины («Подробнее» у строки, карточка величины в quant.js).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.extremum;
  const N = MC.extEngine;
  const X = MC.expr;
  const T0 = MC.extTexts;
  const { chain } = MC.limit; // выражение по действиям — общее с тренажёром «Предел»
  const R = String.raw;
  const ix = T0.ix;
  const core = () => MC.extTrainer._pure;
  const DEC = (l) => (l === 'en' ? '.' : ',');
  const { nt, ptT } = E;

  /* ------------------------------------ названия блоков ------------------------------------ */
  const TITLE = {
    look: ['Локальные экстремумы', 'Local extrema', 'Lokal ekstremumlar'], glob: ['Глобальные экстремумы', 'Global extrema', 'Global ekstremumlar'],
    cand: ['Кандидаты', 'The candidates', 'Nomzodlar'], sign: ['Знаки производной и тип точек', 'The signs of the derivative and the types', 'Hosila ishoralari va nuqtalar turi'], val: ['Значения', 'The values', 'Qiymatlar'],
    curv: ['Вторая производная', 'The second derivative', 'Ikkinchi hosila'], end: ['Ответ', 'The answer', 'Javob'], cmp: ['Значения кандидатов', 'The values of the candidates', 'Nomzodlar qiymatlari'],
    edge: ['Значения и поведение у границ', 'The values and the behaviour at the borders', 'Qiymatlar va chegaralardagi harakat'], bound: ['Точные границы', 'The exact bounds', 'Aniq chegaralar'],
    eqs: ['Условия и уравнения', 'Conditions and equations', 'Shartlar va tenglamalar'], sys: ['Решение системы', 'Solving the system', 'Sistemani yechish'], chk: ['Проверка', 'The check', 'Tekshirish'],
    model: ['Модель', 'The model', 'Model'], best: ['Лучшая точка и ответ', 'The best point and the answer', 'Eng yaxshi nuqta va javob'],
    hess: ['Матрица Гессе', 'The Hessian', 'Gesse matritsasi'], kinds: ['Тип каждой точки', 'The type of every point', 'Har bir nuqta turi'],
    grads: ['Два градиента', 'The two gradients', 'Ikki gradiyent'], touch: ['Точки касания', 'The points of tangency', 'Urinish nuqtalari'],
  };
  const BLOCK = {
    plot: { A: 'look', B: 'glob' }, crit: { A: 'cand', B: 'sign', C: 'val' }, kink: { A: 'cand', B: 'sign', C: 'val' }, second: { A: 'cand', B: 'curv', C: 'end' }, seg: { A: 'cand', B: 'cmp', C: 'glob' },
    line: { A: 'cand', B: 'edge', C: 'bound' }, param: { A: 'eqs', B: 'sys', C: 'chk' }, opt: { A: 'model', B: 'cand', C: 'best' }, two: { A: 'cand', B: 'hess', C: 'kinds' }, lagr: { A: 'grads', B: 'touch', C: 'glob' },
  };
  const blockTitle = (p, key, lang) => TITLE[BLOCK[p.kind][key]][ix(lang)];

  /* ------------------------------------ выкладки величины ------------------------------------ */
  const W = T0.split({
    acts: ['По действиям:', 'Action by action:', 'Amallar bo‘yicha:'],
    nb: ['Высоты слева направо:', 'The heights from left to right:', 'Balandliklar chapdan o‘ngga:'],
    parts: ['Производная каждого слагаемого:', 'The derivative of every term:', 'Har bir hadning hosilasi:'],
    prod: ['Правило произведения:', 'The product rule:', 'Ko‘paytma qoidasi:'],
    quot: ['Правило частного:', 'The quotient rule:', 'Bo‘linma qoidasi:'],
    fact: ['Разложим на множители — нули видны сразу:', 'Factor it, and the zeros are visible at once:', 'Ko‘paytuvchilarga ajratamiz — nollar darrov ko‘rinadi:'],
    zero: ['Проверим подстановкой:', 'Check by substitution:', 'Qo‘yib tekshiramiz:'],
    no0: ['Производная нигде не обращается в ноль.', 'The derivative is never zero.', 'Hosila hech qayerda nolga aylanmaydi.'],
    probe: ['Возьмём пробную точку внутри промежутка:', 'Take a test point inside the interval:', 'Oraliq ichidan sinov nuqtasini olamiz:'],
    turn: ['Знак производной слева и справа от точки:', 'The sign of the derivative on the left and on the right of the point:', 'Nuqtaning chap va o‘ngidagi hosila ishorasi:'],
    near: ['Наклон на очень коротком участке:', 'The slope over a very short stretch:', 'Juda qisqa bo‘lakdagi qiyalik:'],
    ders: ['Производные в этой точке по очереди:', 'The derivatives at this point one after another:', 'Shu nuqtadagi hosilalar navbat bilan:'],
    all: ['Сравниваем все кандидаты:', 'Compare all candidates:', 'Barcha nomzodlarni solishtiramiz:'],
    who: ['Какие точки входят в множество:', 'Which points belong to the set:', 'Qaysi nuqtalar to‘plamga kiradi:'],
    close: ['Возьмём точку у самой границы:', 'Take a point right at the border:', 'Chegaraning o‘zidagi nuqtani olamiz:'],
    far: ['Возьмём точку очень далеко:', 'Take a point very far away:', 'Juda uzoqdagi nuqtani olamiz:'],
    sys: ['Система:', 'The system:', 'Sistema:'],
    put: ['Подставляем связь в цель:', 'Substitute the link into the target:', 'Aloqani maqsadga qo‘yamiz:'],
    grad0: ['Обе частные производные в каждой точке:', 'Both partial derivatives at every point:', 'Har bir nuqtada ikkala xususiy hosila:'],
    par: ['Градиенты в каждой точке параллельны:', 'The gradients are parallel at every point:', 'Har bir nuqtada gradiyentlar parallel:'],
    sgn: ['Смотрим на знаки:', 'Look at the signs:', 'Ishoralarga qaraymiz:'],
    inf1: ['Далеко на линии есть значения за пределами всех найденных, и крайнего среди них нет.', 'Far along the line there are values beyond all those found, and there is no last one among them.', 'Chiziqning uzoqlarida barcha topilganlardan nariroq qiymatlar bor, ular orasida eng chekkasi yo‘q.'],
    kinks: ['Выражение под модулем или корнем обращается в ноль:', 'The expression under the absolute value or the root is zero:', 'Modul yoki ildiz ostidagi ifoda nolga aylanadi:'],
  });
  const tex = (s) => ({ tex: s });
  const text = (s) => ({ text: s });
  const lim = (r, l) => MC.limit.limTex(r, l);
  const num6 = (v, l) => MC.limit.dec(+(+v).toPrecision(6), l, 9);
  const rel = (v) => (Math.abs(v - +(+v).toPrecision(6)) < 1e-12 * Math.max(1, Math.abs(v)) ? ' = ' : R` \approx `);
  const wr = (t) => R`\left(` + t + R`\right)`;
  /** Слагаемые суммы: [{s: знак, a}]. */
  function terms(a, s = 1) {
    if (a.t === 'paren') return terms(a.a, s);
    if (a.t === 'add') return terms(a.a, s).concat(terms(a.b, s));
    if (a.t === 'sub') return terms(a.a, s).concat(terms(a.b, -s));
    if (a.t === 'neg') return terms(a.a, -s);
    return [{ s, a }];
  }
  /** Разложение многочлена по корням: a·(x − x₁)²·…; null — корни не все действительные или не «красивые». */
  function factored(d, roots, lang) {
    const r = MC.limit.ratOf(d, 'x');
    if (!r || r[1].length > 1 || r[0].length < 3) return null;
    const p = r[0].map((c) => c / r[1][0]);
    let rest = p;
    const out = [];
    roots.forEach((x) => {
      let m = 0;
      for (;;) { // деление на (x − x₀), пока делится
        const q = [];
        let c = 0;
        for (let i = rest.length - 1; i >= 0; i--) { c = c * x + rest[i]; if (i) q.unshift(c); }
        if (Math.abs(c) > 1e-6 || rest.length < 2) break;
        rest = q;
        m++;
      }
      if (m) out.push((x === 0 ? 'x' : wr('x ' + (x < 0 ? '+ ' : '- ') + nt(Math.abs(x), lang))) + (m > 1 ? '^{' + m + '}' : ''));
    });
    if (rest.length !== 1 || !out.length) return null;
    const c = N.snap(rest[0]);
    return (c === 1 ? '' : c === -1 ? '-' : nt(c, lang) + R`\,`) + out.join('');
  }
  function more(p, f, lang) {
    const L = W[lang] || W.ru;
    const D = E.dataOf(p);
    const M = D.lm;
    const G = M.plan;
    const tx = (a) => X.toTeX(a, DEC(lang));
    const calc = (a) => { const c = chain(a, lang); return c.length > 1 ? [text(L.acts)].concat(c.map(tex)) : []; };
    const i = Number((/\d+$/.exec(f.name) || [0])[0]) - 1;
    const at = (a, o) => calc(E.plug(a, o));
    const field = (n) => D.byName[n];
    const row = (a, o, lhs) => { const v = N.snap(X.evaluate(a, o)); const c = chain(E.plug(a, o), lang); const end = ' = ' + nt(v, lang); return tex(lhs + ' = ' + (!c.length ? nt(v, lang) : c.length < 5 && c[c.length - 1].endsWith('= ' + nt(v, lang)) ? c.join(' ') : c[0].split(/ (?:=|\\approx) /)[0] + end)); };
    const vals = (list) => [text(L.all)].concat(list.map((n) => tex(field(n).lhs + ' ' + (field(n).rel || '=') + ' ' + (field(n).type === 'num' ? nt(field(n).value, lang) : field(n).show))));
    const derOf = (a, v) => { // правило, по которому взята производная
      const t = terms(a).filter((q) => X.varsOf(q.a).has(v));
      if (t.length > 1) return [text(L.parts)].concat(t.map((q) => tex(wr(tx(q.a)) + "' = " + tx(N.der(q.a, v)))));
      const z = t.length ? t[0].a : a;
      const dep = (n) => n && X.varsOf(n).has(v);
      if ((z.t === 'mul' || z.t === 'div') && dep(z.a) && dep(z.b)) return [text(z.t === 'mul' ? L.prod : L.quot), tex(z.t === 'mul' ? "(uv)' = u'v + uv'" : R`\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^2}`), tex('u = ' + tx(z.a) + R`,\quad u' = ` + tx(N.der(z.a, v))), tex('v = ' + tx(z.b) + R`,\quad v' = ` + tx(N.der(z.b, v)))];
      return [];
    };
    switch (f.help) {
      case 'nodeType': { const q = M.pts[i]; const nd = M.G.nodes; const [a, b, c] = [nd[q.i - 1].y, q.y, nd[q.i + 1].y]; return [text(L.nb), tex(nt(a, lang) + (a < b ? ' < ' : ' > ') + nt(b, lang) + (b < c ? ' < ' : ' > ') + nt(c, lang))]; }
      case 'gMax': case 'gMin': return p.kind === 'plot' ? [text(L.nb), tex(M.G.nodes.map((q) => nt(q.y, lang)).join(lang === 'en' ? R`,\ ` : R`;\ `))] : vals(D.steps.find((s) => s.key === 'v').fields.map((q) => q.name));
      case 'df': return derOf(M.f, 'x');
      case 'dfp': return derOf(G.f, 'x');
      case 'ddf': return derOf(M.d, 'x');
      case 'part': { const [w, v] = [f.name[0], f.name[1]]; return derOf(w === 'g' ? G.g : G.f || M.f, v); }
      case 'hess': case 'hessXY': return derOf(f.name === 'Hyy' ? G.fy : G.fx, f.name === 'Hxx' ? 'x' : 'y');
      case 'zeros': {
        const pts = (p.kind === 'seg' ? G.all : M.pts).filter((q) => q.d0);
        if (!pts.length) return [text(L.no0)];
        const lhs = p.kind === 'opt' ? 'Q' : 'f';
        const fc = factored(M.d, pts.map((q) => q.x), lang);
        return (fc ? [text(L.fact), tex(lhs + "'(x) = " + fc)] : []).concat([text(L.zero)], pts.map((q) => row(M.d, { x: q.x }, lhs + "'(" + nt(q.x, lang) + ')')));
      }
      case 'nod': { const sg = N.special(M.f).sing; const out = M.pts.filter((q) => !q.d0).flatMap((q) => sg.filter((a) => Math.abs(X.evaluate(a, { x: q.x })) < 1e-9 && a.t !== 'var').slice(0, 1).map((a) => tex(tx(a) + R` = 0 \;\Rightarrow\; x = ` + nt(q.x, lang)))); return out.length ? [text(L.kinks)].concat(out) : []; }
      case 'signs': { const q = M.gaps[i]; const x = E.probe(q); const v = N.ev(M.d, x); return [text(L.probe), tex("f'(" + num6(x, lang) + ')' + rel(v) + num6(v, lang) + (v > 0 ? ' > 0' : ' < 0'))]; }
      case 'type': {
        if (p.kind === 'param') { const c = field('c' + (i + 1)); return [text(L.sgn), tex(c.lhs + ' = ' + nt(c.value, lang) + (c.value > 0 ? ' > 0' : ' < 0') + R` \;\Rightarrow\; ` + f.show)]; }
        const q = M.pts[i];
        const s = (v) => (v > 0 ? '+' : '-');
        return [text(L.turn), tex(s(q.sl) + R`\ \to\ ` + s(q.sr) + R` \;\Rightarrow\; ` + f.show)];
      }
      case 'slope': {
        const n = M.pts.filter((q) => !q.d0)[i];
        const h = f.name[0] === 'l' ? -0.001 : 0.001;
        const v = (N.ev(M.f, n.x + h) - n.y) / h;
        return [text(L.near), tex(R`\frac{f(` + num6(n.x + h, lang) + ') - f(' + nt(n.x, lang) + ')}{' + num6(h, lang) + '}' + rel(v) + num6(v, lang))];
      }
      case 'curv': case 'fval': case 'orderV': case 'hessAt': case 'bestY': {
        const q = (p.kind === 'param' ? G.conds : p.kind === 'second' && f.help !== 'fval' ? G.q : M.pts)[i];
        if (f.help === 'hessAt') return at(G.H[{ A: 'xx', B: 'xy', C: 'yy' }[f.name[0]]], { x: M.pts[i].x, y: M.pts[i].y });
        if (f.help === 'bestY') return at(G.y, { x: G.x });
        if (f.help === 'curv') return at(M.dd || G.dd, { x: q.x });
        if (f.help === 'orderV') return at(q.o.list[q.o.n - 1].ast, { x: q.x });
        const o = f.at || {};
        return at(M.f, o);
      }
      case 'verdict': { const c = G.q[i].c; return [text(L.sgn), tex("f''(" + nt(G.q[i].x, lang) + ') = ' + nt(c, lang) + (Math.abs(c) < 1e-9 ? '' : c > 0 ? ' > 0' : ' < 0') + R` \;\Rightarrow\; ` + f.show)]; }
      case 'order': return [text(L.ders)].concat(G.q[i].o.list.map((z) => tex('f' + E.prime(z.n) + '(' + nt(G.q[i].x, lang) + ') = ' + nt(z.v, lang))));
      case 'typeN': return [text(L.sgn), tex('n = ' + G.q[i].o.n + R`,\quad f^{(n)} ` + (G.q[i].o.v > 0 ? '> 0' : '< 0') + R` \;\Rightarrow\; ` + f.show)];
      case 'inside': return [text(L.who)].concat(G.all.map((q) => tex(nt(q.x, lang) + (G.out.includes(q) ? R` \notin ` : R` \in `) + E.setTex(M.set, lang))));
      case 'endLim': {
        const e = f.name === 'la' ? G.l : G.r;
        const far = !Number.isFinite(e.x);
        const x = far ? Math.sign(e.x) * (e.r.kind === 'num' ? 100 : 20) : e.x + (f.name === 'la' ? 0.001 : -0.001);
        const v = N.ev(M.f, x);
        return Number.isFinite(v) ? [text(far ? L.far : L.close), tex('f(' + num6(x, lang) + ')' + rel(v) + num6(v, lang))] : [];
      }
      case 'sup': case 'inf': { const n = D.steps.filter((s) => s.block === 'B').flatMap((s) => s.fields.map((q) => q.name)); return n.length ? vals(n) : []; }
      case 'attained': { const q = f.name === 'hM' ? G.sup : G.inf; return q.has ? [tex(q.at.map((x) => 'f(' + nt(x, lang) + ') = ' + lim(q.r, lang)).join(R`,\quad `))] : []; }
      case 'letter': return [text(L.sys)].concat(G.eqs.map((q, j) => tex(tx(field('e' + (j + 1)).ast || q.ast) + ' = ' + nt(q.rhs, lang))));
      case 'target': return [text(L.put), tex('Q = ' + tx(G.q) + R`,\quad y = ` + tx(G.y))];
      case 'bestQ': return at(G.f, { x: G.x });
      case 'pairs': return [text(L.grad0)].concat(M.pts.flatMap((q) => [['x', G.fx], ['y', G.fy]].map(([v, a]) => row(a, { x: q.x, y: q.y }, 'f_' + v + ptT(q, lang)))));
      case 'pairsL': return [text(L.par)].concat(M.pts.map((q) => { const v = (a) => N.snap(X.evaluate(a, { x: q.x, y: q.y })); return tex(R`\nabla f` + ptT(q, lang) + ' = ' + ptT({ x: v(G.fx), y: v(G.fy) }, lang) + R`,\quad \nabla g = ` + ptT({ x: v(G.gx), y: v(G.gy) }, lang)); }));
      case 'type2': { const q = M.pts[i]; return [text(L.sgn), tex('D = ' + nt(q.D, lang) + (q.D > 0 ? ' > 0' + R`,\quad A = ` + nt(q.A, lang) + (q.A > 0 ? ' > 0' : ' < 0') : ' < 0') + R` \;\Rightarrow\; ` + f.show)]; }
      case 'condM': return (f.name === 'M' ? G.M : G.m) === null ? [text(L.inf1)] : vals(D.steps.find((s) => s.key === 'v').fields.map((q) => q.name));
      default: return [];
    }
  }

  /* ------------------------------------ строки и лист ------------------------------------ */
  /** Понятия «Математической базы» по виду величины. */
  const CONC = {
    nodeType: ['extremum'], locMax: ['extremum'], locMin: ['extremum'], gMax: ['globext', 'weier'], gMin: ['globext', 'weier'], where: ['globext'], inEnd: ['globext'], df: ['derivative'], zeros: ['critpt', 'fermat'], signs: ['mono'], type: ['signrule'], fval: ['extremum'],
    nod: ['critpt', 'oneslope'], slope: ['oneslope'], ddf: ['second'], curv: ['second'], verdict: ['secondtest', 'convex'], order: ['higher'], orderV: ['higher'], typeN: ['higher'], inside: ['weier'], endLim: ['supinf', 'limit'], sup: ['supinf'], inf: ['supinf'], attained: ['supinf', 'weier'],
    dfp: ['derivative'], condD: ['fermat'], condV: ['extremum'], letter: ['fermat'], link: ['model'], target: ['model'], domain: ['model'], bestX: ['model'], bestY: ['model'], bestQ: ['model', 'globext'], part: ['partial'], pairs: ['gradient', 'fermat'], hess: ['hessian'], hessXY: ['hessian'], hessAt: ['hessian'],
    disc: ['hessian'], type2: ['saddle', 'hessian'], pairsL: ['lagrange', 'gradient'], lambda: ['lagrange'], condM: ['lagrange', 'globext'],
  };
  function linesOf(p, key, lang) {
    const G = core();
    const D = E.dataOf(p);
    const s = D.steps.find((q) => q.key === key);
    const sol = new Map((G.solutionSteps(p, lang, 'guided').find((q) => q.key === key) || { lines: [] }).lines.map((l) => [l.key, l]));
    return s.fields.map((f) => {
      const l = sol.get(f.key);
      const plain = f.type === 'text' || f.type === 'expr' || (f.type === 'num' && !f.src && !f.tex);
      const line = f.type === 'choice' ? f.lhs + R`:\ ` + f.show : plain && f.show ? f.lhs + ' ' + (f.rel || '=') + ' ' + f.show : G.lineTex(l);
      return { tex: line, name: f.name, more: more(p, f, lang), c: CONC[f.help] || [] };
    });
  }
  function sheet(p, lang) {
    const G = core();
    const D = E.dataOf(p);
    const title = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s.title]));
    const blocks = [];
    D.steps.forEach((s) => {
      let b = blocks[blocks.length - 1];
      if (!b || b.key !== s.block) blocks.push((b = { key: s.block, title: blockTitle(p, s.block, lang), graph: s.key, items: [] }));
      b.graph = s.key;
      const ex = G.explain(p, s.key, lang);
      b.items.push({ title: title.get(s.key) || s.key, steps: [s.key], hl: { phase: s.key }, lines: linesOf(p, s.key, lang).concat(ex ? { text: ex } : []) });
    });
    return { blocks };
  }
  const sheetTX = {
    ru: { title: 'Полная расшифровка: вся задача на одном листе', hint: 'Каждая величина задачи — по формуле, с подставленными числами. «+» у строки раскрывает выкладки по действиям. Пункты шагов, которые вы ещё не решили, закрыты.' },
    en: { title: 'Full decoding: the whole problem on a single sheet', hint: 'Every quantity of the problem — by a formula, with the numbers substituted. The “+” at a line opens the work step by step. Items of steps you have not solved yet are closed.' },
    uz: { title: 'To‘liq ochib berish: butun masala bitta varaqda', hint: 'Masalaning har bir kattaligi — formula bilan, sonlar qo‘yilgan holda. Satrdagi «+» hisobni amallar bo‘yicha ochadi. Siz hali yechmagan qadamlarning bandlari yopiq.' },
  };
  E.KINDS.forEach((k) => { MC.nnArch[k].sheetTX = sheetTX; });
  MC.extSheet = { sheet, linesOf, more, blockTitle, sheetTX, CONC, factored };
})(typeof window !== 'undefined' ? window : globalThis);
